# frozen_string_literal: true

# == Schema Information
#
# Table name: analysis_chats
#
#  id                    :uuid             not null, primary key
#  phase_id              :uuid             not null
#  user_id               :uuid
#  created_at            :datetime         not null
#  updated_at            :datetime         not null
#  name                  :string
#  moved_from_insight_id :uuid
#
# Indexes
#
#  index_analysis_chats_on_moved_from_insight_id  (moved_from_insight_id) UNIQUE
#  index_analysis_chats_on_phase_id               (phase_id)
#  index_analysis_chats_on_user_id                (user_id)
#
# Foreign Keys
#
#  fk_rails_...  (moved_from_insight_id => analysis_insights.id) ON DELETE => cascade
#  fk_rails_...  (phase_id => phases.id) ON DELETE => cascade
#  fk_rails_...  (user_id => users.id) ON DELETE => nullify
#
module Analysis
  # The questions a manager asks AI about the inputs of a phase in one
  # conversation, so a follow-up question reads the earlier answers. The
  # questions belong to the phase's analysis as any other question.
  #
  # A moved chat shows a question or summary of the AI analysis screens (see
  # MoveInsightsToChatsService). It has no user: every manager of the phase
  # reads it, and nobody changes it.
  class Chat < ::ApplicationRecord
    NAME_LENGTH = 80
    SUMMARY_NAME = 'Summary'

    belongs_to :phase
    belongs_to :user, optional: true
    belongs_to :moved_from_insight, class_name: 'Analysis::Insight', optional: true
    has_many :questions, -> { order(:created_at) }, class_name: 'Analysis::Question', dependent: :destroy, inverse_of: :chat

    # The question of a moved chat stays a question of the AI analysis
    # screens, so it outlives the chat (as when the phase goes). Runs before
    # the questions are destroyed with the chat.
    before_destroy :keep_moved_questions, prepend: true

    validates :name, presence: true, length: { maximum: NAME_LENGTH }

    scope :moved, -> { where.not(moved_from_insight_id: nil) }

    delegate :project, to: :phase

    # A new chat is named after its first question.
    def self.name_for(question)
      question.squish.truncate(NAME_LENGTH)
    end

    def moved?
      moved_from_insight_id.present?
    end

    private

    def keep_moved_questions
      return if !moved?

      questions.update_all(chat_id: nil)
      questions.reset
    end
  end
end
