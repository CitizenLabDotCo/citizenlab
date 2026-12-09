# frozen_string_literal: true

module ReportBuilder
  module WebApi
    module V1
      class ReportsController < ::ApplicationController
        skip_before_action :authenticate_user

        def index
          default_scope = ReportBuilder::Report.global.listable # No phase_id means global reports
          finder_params = {}.tap do |f_params|
            # Avoid to create params with nil values if they are not present
            f_params[:text_search] = params[:search] if params.key?(:search)
            f_params[:owners] = params[:owner_id] if params.key?(:owner_id)

            if params.key?(:service)
              f_params[:service_reports] = case params[:service]&.downcase
              when 'true' then true
              when 'false' then false
              end
            end

            if params.key?(:community_monitor)
              default_scope = ReportBuilder::Report.listable # We need to include reports with a phase id to find community_monitor
              f_params[:community_monitor] = true # Just the presence of the param is enough - false does not mean anything
            end
          end

          reports = policy_scope(default_scope)
            .then { ReportBuilder::ReportFinder.new(_1, **finder_params).execute }
            .then { paginate(_1) }

          render json: linked_json(
            reports,
            ReportSerializer,
            params: jsonapi_serializer_params
          )
        end

        def show
          render json: serialize_report(report)
        end

        def create
          report = authorize(ReportBuilder::Report.new(create_params))

          # No screen reaches past a phase's first report yet, so two admins asking at
          # once would leave one of them holding a report nobody can open or delete.
          # A copy never lands here: it comes off the phase.
          existing = existing_phase_report(report)
          return render json: serialize_report(existing), status: :ok if existing

          side_fx_service.before_create(report, current_user)
          return send_unprocessable_entity(report) unless report.save

          side_fx_service.after_create(report, current_user)
          render json: serialize_report(report), status: :created
        end

        def copy
          # We wrap the whole report creation in a transaction to ensure that the layout
          # duplication (that is persisted directly — see {ContentBuilder::Layout#duplicate!}
          # is rolled back if the report copy fails.
          report_copy = ActiveRecord::Base.transaction do
            copy = report.dup.tap do |copy_|
              copy_.name = generate_copy_name(report.name)
              copy_.owner_id = current_user.id
              # A copy of a project report stays about the project, so it reads the same
              # rows as the report it was copied from. A copy of a phase report is taken
              # off the phase: it is a draft to work on, not one more report for the
              # phase to show.
              copy_.phase_id = nil
              copy_.visible = false
              copy_.layout = report.layout.duplicate!
            end

            authorize(copy)
            side_fx_service.before_create(copy, current_user)

            copy.save!
            # Update self-references in the layout to point to the new report. The report
            # copy must be saved before this operation, because it needs an ID.
            copy.layout.update!(craftjs_json: JSON.parse(
              copy.layout.craftjs_json.to_json.gsub(report.id.to_s, copy.id.to_s)
            ))

            side_fx_service.after_create(copy, current_user)

            copy
          end

          render json: serialize_report(report_copy), status: :created
        rescue ActiveRecord::RecordInvalid => e
          record = e.record
          record.is_a?(ReportBuilder::Report) ? send_unprocessable_entity(record) : raise
        end

        def update
          report.attributes = update_params
          side_fx_service.before_update(report, current_user)

          unless ReportSaver.new(report, current_user).save
            return send_unprocessable_entity(report)
          end

          side_fx_service.after_update(report, current_user)
          render json: serialize_report(report), status: :ok
        end

        def destroy
          side_fx_service.before_destroy(report, current_user)
          if report.destroy
            side_fx_service.after_destroy(report, current_user)
            head :no_content
          else
            head :internal_server_error
          end
        end

        def layout
          render json: ReportLayoutSerializer.new(
            report.layout,
            params: jsonapi_serializer_params
          ).serializable_hash
        end

        # The report's version history: who changed it and when, newest first.
        def edits
          render json: linked_json(
            paginate(report.edits.latest_first.includes(:user)),
            EditSerializer,
            params: jsonapi_serializer_params
          )
        end

        # Composes the whole report layout with an LLM in the background and returns
        # the Jobs::Tracker for the frontend to poll. Overwrites whatever the layout
        # holds, which is why the frontend confirms first.
        #
        # Refuses with 409 while a run is in progress: a second run would race the
        # first to write the same layout, and both are paid model calls.
        def generate
          # The lock makes the in-progress check + enqueue atomic across concurrent requests.
          tracker = begin
            ::CitizenLab::LockManager.try_with_transaction_lock("generate_report/#{report.id}") do
              enqueue_generate_report_job.tracker unless report.running_generation_tracker || report.chat&.running?
            end
          rescue ::CitizenLab::LockManager::FailedToLock
            nil
          end

          if tracker
            render json: ::WebApi::V1::Jobs::TrackerSerializer.new(
              tracker,
              params: jsonapi_serializer_params
            ).serializable_hash, status: :accepted
          else
            render json: { errors: { base: [{ error: 'generation_in_progress' }] } }, status: :conflict
          end
        end

        # Asks the run that is going — a generation or a chat turn — to stop. The loop
        # reads the flag between rounds, so a round in flight finishes first and what
        # was written up to then is saved.
        def cancel_generation
          authorize report, :cancel_generation?
          report.recover_lost_runs!
          run = report.runs.running.newest_first.first

          if run.nil?
            return render json: { errors: { base: [{ error: 'not_running' }] } }, status: :not_found
          end

          run.update!(cancel_requested_at: Time.current) unless run.cancel_requested?
          render json: {
            data: {
              id: run.id,
              type: 'generation_cancel',
              attributes: { requested_at: run.cancel_requested_at }
            }
          }, status: :accepted
        end

        # The report chat: the conversation and what it changed.
        def chat
          report.recover_lost_runs!
          render json: chat_json(report.chat)
        end

        # Adds the admin's turn and starts the model's. The turn itself runs in the
        # background; the panel follows it by polling #chat.
        #
        # Refuses with 409 while the model is already working on this report — another
        # admin's turn, or a generation: two runs would write the same layout at once,
        # and both are paid model calls.
        #
        # The panel sends the layout as it stands in the editor, unsaved edits and all,
        # and that is what the model revises. Without it a turn would silently discard
        # whatever the admin had changed but not yet saved.
        def chat_turn
          report.recover_lost_runs!
          chat = report.chat!(locale: current_user.locale.to_s)

          # Authorize first (reading `report` does that), then look at the input.
          # Not `require`: a blank or too long message is a 422 with a code the panel
          # can read, not a raised ParameterMissing.
          message = params[:message].to_s.strip
          error = message_error(message)
          return render json: { errors: { message: [{ error: error }] } }, status: :unprocessable_entity if error

          started = chat.with_lock do
            next false if chat.running? || report.running_generation_tracker

            # Shown in the panel only. The model is sent the admin's words inside a
            # prompt that carries the report, which the run records itself.
            turn = chat.messages.create!(role: 'user', content: message, replayed: false, author: current_user)
            chat.update!(status: 'running', last_error_code: nil, turn_started_at: Time.current)
            # In the same transaction, so a turn is never marked running without a
            # job to end it.
            enqueue_revise_report_job(message, turn)
            true
          end

          if started
            render json: chat_json(chat), status: :created
          else
            render json: { errors: { base: [{ error: 'conversation_busy' }] } }, status: :conflict
          end
        end

        private

        def message_error(message)
          if message.blank?
            'blank'
          elsif message.length > ::AIAssistant::Message::MAX_CONTENT_LENGTH
            'too_long'
          end
        end

        # The chat as the panel shows it: a turn is a role, a line of text and a
        # timestamp. `pending` is true while the model is at work on the report, a
        # generation included, so the panel does not offer a turn that would be
        # refused. `changed_layout` tells the panel to pull the new layout into the
        # editor — only then, or it would overwrite edits the admin has not saved.
        def chat_json(chat)
          {
            data: {
              id: chat&.id || report.id,
              type: 'report_chat',
              attributes: {
                turns: chat_turns(chat),
                pending: chat&.running? || report.running_generation_tracker.present?
              }
            }
          }
        end

        def enqueue_revise_report_job(message, turn)
          ReportBuilder::ReviseReportJob
            .with_tracking(owner: current_user)
            .perform_later(
              report,
              instruction: message,
              # The report's own locale, not the locale of whoever is asking: a report
              # is written in one language, and a chart added to it in another is a
              # chart the rest of the report cannot be read with.
              locale: (report.chat&.locale.presence || current_user.locale).to_s,
              craftjs_json: params[:craftjs_json]&.to_unsafe_h,
              # Which turn this job answers: by the time it runs, the chat may have
              # given up on it and moved on to a newer question.
              turn_id: turn.id
            )
        end

        def chat_turns(chat)
          return [] if chat.nil?

          chat.messages.displayed.includes(:run).map do |message|
            turn = { 'role' => message.role, 'text' => message.content, 'at' => message.created_at.iso8601 }
            next turn if message.user?

            turn.merge('changed_layout' => message.run&.applied? || false)
          end
        end

        def enqueue_generate_report_job
          ReportBuilder::GenerateReportJob
            .with_tracking(owner: current_user)
            .perform_later(report, locale: current_user.locale.to_s)
        end

        def report
          @report ||= authorize(
            ReportBuilder::Report.includes(:layout).find(params[:id])
          )
        end

        # Ordered as Phase#report orders them, so this is the one the screens show.
        def existing_phase_report(report)
          return nil if report.phase_id.blank?

          ReportBuilder::Report.where(phase_id: report.phase_id).order(:created_at, :id).first
        end

        def create_params
          attributes = {
            'owner' => current_user,
            'layout_attributes' => {
              'craftjs_json' => {},
              'enabled' => true,
              'code' => 'report'
            }
          }.deep_merge(params.require(:report).permit(:phase_id, :project_id, :community_monitor))
            .deep_merge(shared_params.to_h)

          if attributes['name'].blank? && attributes['project_id'].present?
            attributes['name'] = project_report_name(attributes['project_id'])
          end

          attributes
        end

        # A project's report is named after the project, so the caller needs no name
        # field. Report names are unique platform-wide, hence the numbered fallback.
        def project_report_name(project_id)
          basename = MultilocService.new.t(::Project.find(project_id).title_multiloc)
          return basename unless ReportBuilder::Report.exists?(name: basename)

          generate_copy_name(basename)
        end

        def update_params
          @update_params ||= shared_params.tap do |parameters|
            if parameters.key?(:layout_attributes)
              parameters[:layout_attributes][:id] = report.layout.id
            end
          end
        end

        def shared_params
          parameters = params
            .require(:report)
            .permit(
              :name,
              :visible,
              :year,
              :quarter,
              layout: [craftjs_json: {}]
            )

          parameters[:layout_attributes] = parameters.delete(:layout) if parameters.key?(:layout)
          parameters
        end

        def serialize_report(report)
          options = { params: jsonapi_serializer_params, include: %i[layout phase] }
          ReportSerializer.new(report, options).serializable_hash.to_json
        end

        def side_fx_service
          @side_fx_service ||= ::ReportBuilder::SideFxReportService.new
        end

        def generate_copy_name(basename)
          candidate_generator = Enumerator.new do |enum|
            (1..).each { |i| enum.yield "#{basename} (#{i})" }
          end

          candidate_generator.each_slice(25).each do |candidates|
            taken_names = ReportBuilder::Report.where(name: candidates).pluck(:name)
            available_names = candidates - taken_names
            return available_names.first if available_names.present?
          end
        end
      end
    end
  end
end
