# frozen_string_literal: true

# == Schema Information
#
# Table name: ai_assistant_tool_calls
#
#  id               :uuid             not null, primary key
#  message_id       :uuid             not null
#  tool_use_id      :string           not null
#  name             :string           not null
#  arguments        :jsonb            not null
#  pinned_arguments :jsonb            not null
#  status           :string           not null
#  result           :text
#  decided_by_id    :uuid
#  decided_at       :datetime
#  reason           :text
#  created_at       :datetime         not null
#  updated_at       :datetime         not null
#
# Indexes
#
#  index_ai_assistant_tool_calls_on_decided_by_id  (decided_by_id)
#  index_ai_assistant_tool_calls_on_message_id     (message_id)
#
# Foreign Keys
#
#  fk_rails_...  (decided_by_id => users.id) ON DELETE => nullify
#  fk_rails_...  (message_id => ai_assistant_messages.id) ON DELETE => cascade
#
module AIAssistant
  # A tool call made by the model. Read-only tools run right away; write tools are only
  # stored, and run once the user approves them.
  class ToolCall < ApplicationRecord
    STATUSES = %w[pending auto_executed awaiting_user approved executed failed rejected expired].freeze
    # Statuses that still wait for a decision or for the approved tool to finish.
    UNDECIDED_STATUSES = %w[awaiting_user approved].freeze
    AWAITING_USER_TTL = 24.hours
    # An approved change runs in the request that approves it, so one still approved after
    # this was interrupted.
    RUN_TIMEOUT = 10.minutes
    # The tool the model calls to ask the user questions (see AskUserTool).
    ASK_USER_TOOL = 'ask_user'

    belongs_to :message, class_name: 'AIAssistant::Message', inverse_of: :tool_calls
    belongs_to :decided_by, class_name: 'User', optional: true

    enum :status, STATUSES.index_by(&:itself)

    scope :overdue, -> { awaiting_user.where(created_at: ...AWAITING_USER_TTL.ago) }
    scope :interrupted_approvals, -> { approved.where(decided_at: ...RUN_TIMEOUT.ago) }

    validates :tool_use_id, :name, presence: true

    delegate :conversation, to: :message

    def overdue?
      awaiting_user? && created_at < AWAITING_USER_TTL.ago
    end

    def question?
      name == ASK_USER_TOOL
    end

    # What the model gets back as the result of this call.
    def result_for_llm
      result.presence || { error: 'The tool call was interrupted.' }.to_json
    end
  end
end
