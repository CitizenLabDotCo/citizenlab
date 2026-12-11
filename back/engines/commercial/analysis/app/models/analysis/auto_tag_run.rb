# frozen_string_literal: true

# == Schema Information
#
# Table name: analysis_auto_tag_runs
#
#  id                 :uuid             not null, primary key
#  phase_id           :uuid             not null
#  user_id            :uuid
#  background_task_id :uuid             not null
#  status             :string           default("queued"), not null
#  tags_count         :integer
#  created_at         :datetime         not null
#  updated_at         :datetime         not null
#  done_count         :integer
#
# Indexes
#
#  index_analysis_auto_tag_runs_on_background_task_id  (background_task_id)
#  index_analysis_auto_tag_runs_on_phase_id            (phase_id)
#  index_analysis_auto_tag_runs_on_user_id             (user_id)
#
# Foreign Keys
#
#  fk_rails_...  (background_task_id => analysis_background_tasks.id) ON DELETE => cascade
#  fk_rails_...  (phase_id => phases.id) ON DELETE => cascade
#  fk_rails_...  (user_id => users.id) ON DELETE => nullify
#
module Analysis
  # A manager auto-tagging the inputs of a phase from the input manager (see
  # AutoTagService). The auto-tagging task on the phase's main analysis does
  # the tagging; the run copies its taggings onto the project's tags.
  # `tags_count` is the number of project tags the run applied, and
  # `done_count` the number of inputs it got through, fewer than its inputs
  # when it failed partway.
  class AutoTagRun < ::ApplicationRecord
    STATUSES = %w[queued in_progress succeeded failed].freeze
    # Platform tags are the inputs' own project tags already.
    AUTO_TAGGING_METHODS = (AutoTaggingTask::AUTO_TAGGING_METHODS - %w[platform_topic]).freeze

    belongs_to :phase
    belongs_to :user, optional: true
    belongs_to :background_task, class_name: 'Analysis::AutoTaggingTask'

    validates :status, inclusion: { in: STATUSES }

    delegate :project, to: :phase
    delegate :auto_tagging_method, :analysis, to: :background_task

    scope :running, -> { where(status: %w[queued in_progress]) }

    def running?
      %w[queued in_progress].include?(status)
    end

    def input_ids
      background_task.filters['input_ids'] || []
    end
  end
end
