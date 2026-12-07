# frozen_string_literal: true

# == Schema Information
#
# Table name: report_builder_reports
#
#  id                :uuid             not null, primary key
#  name              :string
#  owner_id          :uuid
#  created_at        :datetime         not null
#  updated_at        :datetime         not null
#  phase_id          :uuid
#  visible           :boolean          default(FALSE), not null
#  name_tsvector     :tsvector
#  year              :integer
#  quarter           :integer
#  community_monitor :boolean          default(FALSE), not null
#  project_id        :uuid
#
# Indexes
#
#  index_report_builder_reports_on_name           (name) UNIQUE
#  index_report_builder_reports_on_name_tsvector  (name_tsvector) USING gin
#  index_report_builder_reports_on_owner_id       (owner_id)
#  index_report_builder_reports_on_phase_id       (phase_id)
#  index_report_builder_reports_on_project_id     (project_id)
#
# Foreign Keys
#
#  fk_rails_...  (owner_id => users.id)
#  fk_rails_...  (phase_id => phases.id)
#  fk_rails_...  (project_id => projects.id)
#
module ReportBuilder
  class Report < ::ApplicationRecord
    include PgSearch::Model

    belongs_to :owner, class_name: 'User', optional: true
    belongs_to :phase, class_name: 'Phase', optional: true
    # A report is about a phase, a whole project, or neither (a global report);
    # never both.
    belongs_to :project, optional: true
    has_many :published_graph_data_units, dependent: :destroy
    has_many :jobs_trackers, class_name: '::Jobs::Tracker', as: :context, dependent: :destroy
    # The conversation in which the model wrote and revised the report. One per report,
    # shared by everyone who may edit it, so it has no owner. Its runs are
    # AIAssistant::Run rows.
    #
    # delete, not destroy: a conversation holds every message of every run, and the
    # foreign keys take its messages, tool calls and runs with it. Loading them all
    # to delete them one at a time buys nothing.
    has_one :chat, -> { where(surface_key: CHAT_SURFACE_KEY) },
      class_name: '::AIAssistant::Conversation', as: :subject, dependent: :delete

    # The "your report is ready" notification points at the report, so deleting one
    # would otherwise be refused by the foreign key. Nullifying is tried first and
    # fails — ReportGenerated validates the report's presence — which leaves the
    # notification to be destroyed along with the report it was about.
    # before_destroy must be declared above the association: rails/rails#5205.
    before_destroy :remove_notifications
    has_many :notifications, class_name: '::Notification', dependent: :nullify

    has_one(
      :layout,
      class_name: 'ContentBuilder::Layout', as: :content_buildable,
      dependent: :destroy
    )

    accepts_nested_attributes_for :layout

    scope :global, -> { where(phase_id: nil) }

    CHAT_SURFACE_KEY = 'report_builder'
    # A run that wrote the whole report, as opposed to a chat turn that changed it.
    GENERATION_KIND = 'generation'
    REVISION_KIND = 'revision'

    # How long a run can go without a sign of life before anyone asks whether it is
    # lost. A run writes its checkpoint every round, and a round is bounded by the
    # provider timeout, so a going run is never this quiet. A run whose job waits in
    # the queue is: after a kill or before a retry nothing writes. So past this the
    # queue is asked, and the run is only lost if no job is left to continue it.
    RUN_ASSUMED_LOST_AFTER = 90.minutes

    FAILED_TURN_REPLY = 'Something went wrong on my side. Please try again.'

    # How long a job that is still in the queue is believed to be coming back. The
    # queue is the test of whether a generation is going, but a row que will never
    # poll again looks alive forever. Past this without a sign of life the report is
    # listed, a new run allowed and the run failed, so such a row cannot hide or
    # block a report for good.
    JOB_ASSUMED_STUCK_AFTER = 3.hours

    # The reports the admin's report overview may show — the scope the index endpoint
    # starts from. Everything qualifies but one case: a report about a whole project
    # is created as an empty shell the moment an admin asks for one, and the composer
    # only fills it minutes later. Listing the shell offers a report that opens onto
    # nothing, so it waits out the run.
    #
    # It is listed again the moment the run is over, with or without content: a run
    # that failed leaves a report the admin still has to be able to open, generate
    # again or delete, and a report nobody can see is a report nobody can delete.
    scope :listable, lambda {
      where(
        <<~SQL.squish,
          report_builder_reports.project_id IS NULL
          OR EXISTS (
            SELECT 1 FROM content_builder_layouts
            WHERE content_builder_layouts.content_buildable_type = 'ReportBuilder::Report'
              AND content_builder_layouts.content_buildable_id = report_builder_reports.id
              AND content_builder_layouts.craftjs_json <> '{}'::jsonb
          )
          OR NOT EXISTS (
            SELECT 1 FROM jobs_trackers
            WHERE jobs_trackers.root_job_type = :job
              AND jobs_trackers.completed_at IS NULL
              AND jobs_trackers.updated_at > :since
              AND jobs_trackers.context_type = 'ReportBuilder::Report'
              AND jobs_trackers.context_id = report_builder_reports.id
              AND EXISTS (
                SELECT 1 FROM public.que_jobs
                WHERE que_jobs.finished_at IS NULL
                  AND que_jobs.expired_at IS NULL
                  AND (
                    que_jobs.id = jobs_trackers.root_job_id
                    OR que_jobs.data @> jsonb_build_object('root_job_id', jobs_trackers.root_job_id)
                  )
              )
          )
        SQL
        job: ReportBuilder::GenerateReportJob.name,
        since: JOB_ASSUMED_STUCK_AFTER.ago
      )
    }
    pg_search_scope :search_name, against: :name_tsvector, using: {
      tsearch: { tsvector_column: 'name_tsvector', prefix: true }
    }

    validates :name, uniqueness: true, allow_nil: true
    validates :project_id, absence: true, if: :phase?
    validates :visible, inclusion: { in: [false], unless: :phase? }
    validates :year, numericality: { in: 2024..2050 }, allow_nil: true
    validates :quarter, numericality: { in: 1..4 }, allow_nil: true

    def phase?
      !phase_id.nil?
    end

    def project?
      !project_id.nil?
    end

    # The project the report is about, whether it is scoped to the whole project or
    # to one of its phases.
    def reported_project
      project || phase&.project
    end

    # The projects whose rows this report's reporting queries read, whoever runs them,
    # so that everyone working on the report sees the same data. Nil for a report
    # about no project: its queries read whatever the person running them may read.
    def scope_project_ids
      [reported_project.id] if reported_project
    end

    # @param locale [String] only used when the chat does not exist yet.
    def chat!(locale:)
      chat || create_chat!(locale: locale)
    rescue ActiveRecord::RecordNotUnique
      # Another request created it first: there is one chat per report.
      reload_chat
    end

    def runs
      ::AIAssistant::Run.where(
        conversation_id: ::AIAssistant::Conversation.where(subject: self, surface_key: CHAT_SURFACE_KEY).select(:id)
      )
    end

    # Is the chat still waiting on this turn? A job that sat in the queue can wake up
    # to find its turn given up on (see #recover_lost_runs!) and a newer question in
    # its place.
    def current_chat_turn?(turn_id)
      return false unless chat&.running?

      latest_question&.id == turn_id
    end

    # Ends the chat turn the model still owes an answer to, telling the admin it
    # failed so they can ask again.
    def fail_chat_turn!(error_code)
      return if chat.nil?

      chat.with_lock do
        next unless chat.running?

        # The panel's answer, not the model's: no run wrote it, and the model never
        # hears it. It is the admin's because their question is what went unanswered.
        chat.messages.create!(
          role: 'assistant', content: FAILED_TURN_REPLY, replayed: false,
          author_id: latest_question&.author_id
        )
        chat.fail_turn!(error_code)
      end
    end

    # A worker that dies without failing its job leaves a run that never stops, and
    # a chat that waits for it forever: the admin could neither ask again nor stop it.
    #
    # The clock alone cannot tell: a killed or retried job waits in the queue without
    # a sign of life, behind anything more urgent, and failing its run would let a
    # second generation start beside it. So a quiet run is lost only when no job is
    # left to continue it, or when it has been quiet for longer than any queue.
    def recover_lost_runs!
      quiet = runs.running.where(updated_at: ...RUN_ASSUMED_LOST_AFTER.ago).to_a
      lost = quiet.reject { |run| run.updated_at > JOB_ASSUMED_STUCK_AFTER.ago && job_left_for?(run) }
      lost.each do |run|
        failed = ::AIAssistant::Run.running.where(id: run.id).update_all(stopped_because: 'failed', updated_at: Time.current)
        # Nothing clears up after a run that is given up on, so it is asked for here.
        # As a job: this runs on every poll of the chat panel.
        ReportBuilder::DiscardOrphanedRunWorkJob.perform_later(run.id) if failed == 1
      end

      turn_started_at = chat&.running? && chat.turn_started_at
      fail_chat_turn!('turn_timed_out') if turn_started_at && turn_started_at < RUN_ASSUMED_LOST_AFTER.ago
    end

    # The run that wrote what the report holds now, if a model wrote it. A run that
    # stopped without saving is not it, however it stopped: what the report holds is
    # still the work of the last run that did save.
    def last_generation
      runs.where(kind: GENERATION_KIND).applied.newest_first.first
    end

    # The tracker of the generation still running for this report, if any — the
    # same question the listable scope asks in SQL, for a single report. Failed
    # jobs complete their tracker (with job_errors), so they don't block a new run.
    #
    # Running means its job is still in the queue, which holds for a job that was
    # killed and waits to be run again. The tracker is touched every round, so the
    # clock only ends the wait for a row que will never poll again.
    def running_generation_tracker
      open_trackers(ReportBuilder::GenerateReportJob)
        .where(updated_at: JOB_ASSUMED_STUCK_AFTER.ago..)
        .order(created_at: :desc)
        .find(&:live?)
    end

    def public?
      phase? && phase.started? && visible?
    end

    private

    def open_trackers(job_class)
      ::Jobs::Tracker.where(context: self, root_job_type: job_class.name, completed_at: nil)
    end

    # Is a job that could still continue this run in the queue?
    def job_left_for?(run)
      job_class = run.kind == GENERATION_KIND ? ReportBuilder::GenerateReportJob : ReportBuilder::ReviseReportJob
      open_trackers(job_class).any?(&:live?)
    end

    # The last question an admin asked: the turn the chat is on, and whose author a
    # run of it belongs to.
    def latest_question
      chat.messages.where(role: 'user').displayed.order(:position).last
    end

    def remove_notifications
      notifications.each do |notification|
        notification.destroy! unless notification.update(report: nil)
      end
    end
  end
end
