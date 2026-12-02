# frozen_string_literal: true

# == Schema Information
#
# Table name: analysis_tag_suggestion_runs
#
#  id               :uuid             not null, primary key
#  phase_id         :uuid             not null
#  user_id          :uuid
#  status           :string           default("queued"), not null
#  input_ids        :jsonb            not null
#  total_count      :integer          default(0), not null
#  suggest_new_tags :boolean          default(FALSE), not null
#  locale           :string           not null
#  suggestions      :jsonb            not null
#  created_at       :datetime         not null
#  updated_at       :datetime         not null
#
# Indexes
#
#  index_analysis_tag_suggestion_runs_on_phase_id  (phase_id)
#  index_analysis_tag_suggestion_runs_on_user_id   (user_id)
#
# Foreign Keys
#
#  fk_rails_...  (phase_id => phases.id) ON DELETE => cascade
#  fk_rails_...  (user_id => users.id) ON DELETE => nullify
#
module Analysis
  # AI suggestions of project tags for the inputs of a phase, waiting for a
  # manager to review them. `suggestions` holds one group per tag: an existing
  # tag by `topic_id`, or a new one by `name`, each with its `input_ids`.
  # Only ids and tag names are kept, never input text.
  class TagSuggestionRun < ::ApplicationRecord
    STATUSES = %w[queued in_progress succeeded failed].freeze
    # Suggestions are for reviewing now; they go stale as inputs change.
    LIFETIME = 1.day
    MAX_INPUTS = 500

    belongs_to :phase
    belongs_to :user, optional: true

    validates :status, inclusion: { in: STATUSES }
    validates :locale, presence: true

    scope :live, -> { where('analysis_tag_suggestion_runs.created_at > ?', LIFETIME.ago) }
    scope :expired, -> { where(analysis_tag_suggestion_runs: { created_at: ..LIFETIME.ago }) }

    delegate :project, to: :phase

    def capped?
      total_count > input_ids.size
    end

    def succeeded?
      status == 'succeeded'
    end

    def group_for(topic_id: nil, name: nil)
      suggestions.find do |group|
        topic_id ? group['topic_id'] == topic_id : group['topic_id'].nil? && group['name'] == name
      end
    end
  end
end
