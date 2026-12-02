# frozen_string_literal: true

module Analysis
  module WebApi
    module V1
      # A manager asking AI which project tags fit the inputs they are looking
      # at, then keeping the suggestions they agree with.
      class TagSuggestionRunsController < ApplicationController
        skip_after_action :verify_policy_scoped

        # `filters` takes the parameters of the ideas index, so the run reads the
        # inputs the manager has listed, the most recent first.
        def create
          phase = Phase.find(params[:phase_id])
          run = TagSuggestionRun.new(
            phase:,
            user: current_user,
            locale: current_user.locale,
            suggest_new_tags: AppConfiguration.instance.feature_activated?('advanced_autotagging')
          )
          authorize run

          input_ids = listed_input_ids(phase.project)
          run.assign_attributes(input_ids: input_ids.first(TagSuggestionRun::MAX_INPUTS), total_count: input_ids.size)
          TagSuggestionRun.expired.delete_all
          run.save!
          TagSuggestionJob.perform_later(run)

          render json: serialize(run), status: :created
        end

        def show
          run = TagSuggestionRun.live.find(params[:id])
          authorize run

          render json: serialize(run)
        end

        def accept
          run = TagSuggestionRun.live.find(params[:id])
          authorize run
          return render(json: { errors: { base: [{ error: 'not_ready' }] } }, status: :unprocessable_entity) if !run.succeeded?

          TagSuggestionAcceptance.new(run, current_user).accept!(accepted_params)
          head :no_content
        end

        private

        def listed_input_ids(project)
          listed = IdeasFinder.new(
            params.fetch(:filters, {}),
            scope: policy_scope(Idea).submitted_or_published,
            current_user:,
            survey_responses: true
          ).find_records
          Idea.where(id: listed.pluck(:id), project:).order(created_at: :desc, id: :asc).pluck(:id)
        end

        def accepted_params
          params.require(:suggestions).map do |group|
            group.permit(:topic_id, :name, input_ids: []).to_h.symbolize_keys
          end
        end

        def serialize(run)
          TagSuggestionRunSerializer.new(run, params: jsonapi_serializer_params).serializable_hash
        end
      end
    end
  end
end
