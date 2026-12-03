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
    belongs_to :phase
    belongs_to :user, optional: true
    has_many :questions, -> { order(:created_at) }, class_name: 'Analysis::Question', dependent: :nullify, inverse_of: :chat

    delegate :project, to: :phase
  end
end
