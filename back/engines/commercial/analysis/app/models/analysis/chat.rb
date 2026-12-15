# frozen_string_literal: true

# == Schema Information
#
# Table name: analysis_chats
#
#  id         :uuid             not null, primary key
#  phase_id   :uuid             not null
#  user_id    :uuid
#  created_at :datetime         not null
#  updated_at :datetime         not null
#  name       :string
#
# Indexes
#
#  index_analysis_chats_on_phase_id  (phase_id)
#  index_analysis_chats_on_user_id   (user_id)
#
# Foreign Keys
#
#  fk_rails_...  (phase_id => phases.id) ON DELETE => cascade
#  fk_rails_...  (user_id => users.id) ON DELETE => nullify
#
module Analysis
  # The questions a manager asks AI about the inputs of a phase in one
  # conversation, so a follow-up question reads the earlier answers. The
  # questions belong to the phase's analysis as any other question.
  class Chat < ::ApplicationRecord
    NAME_LENGTH = 80

    belongs_to :phase
    belongs_to :user, optional: true
    has_many :questions, -> { order(:created_at) }, class_name: 'Analysis::Question', dependent: :destroy, inverse_of: :chat

    validates :name, presence: true, length: { maximum: NAME_LENGTH }

    delegate :project, to: :phase

    # A new chat is named after its first question.
    def self.name_for(question)
      question.squish.truncate(NAME_LENGTH)
    end
  end
end
