# frozen_string_literal: true

# == Schema Information
#
# Table name: ai_assistant_conversations
#
#  id              :uuid             not null, primary key
#  user_id         :uuid
#  subject_type    :string           not null
#  subject_id      :uuid             not null
#  surface_key     :string           not null
#  locale          :string           not null
#  status          :string           default("idle"), not null
#  last_error_code :string
#  turn_started_at :datetime
#  created_at      :datetime         not null
#  updated_at      :datetime         not null
#
# Indexes
#
#  index_ai_assistant_conversations_on_subject         (subject_type,subject_id)
#  index_ai_assistant_conversations_on_user_id         (user_id)
#  index_ai_assistant_conversations_shared_on_subject  (subject_type,subject_id,surface_key) UNIQUE WHERE (user_id IS NULL)
#
# Foreign Keys
#
#  fk_rails_...  (user_id => users.id) ON DELETE => cascade
#
module AIAssistant
  # A chat between a user and the AI assistant about one record (the subject), e.g. the
  # survey of a phase. +surface_key+ says where the assistant is used, which decides its
  # prompt and tools.
  #
  # The report builder keeps its chat here too, under its own surface key. That chat
  # has no user: it is the report's, shared by everyone who may edit the report, and
  # there is one per report. The assistant's endpoints only reach conversations the
  # current user owns, so they never see it.
  class Conversation < ApplicationRecord
    STATUSES = %w[idle running awaiting_user failed].freeze
    # A running turn stores a message more often than this, unless its job was lost.
    TURN_TIMEOUT = 10.minutes

    belongs_to :user, optional: true
    belongs_to :subject, polymorphic: true

    has_many :messages, -> { order(:position) }, class_name: 'AIAssistant::Message', dependent: :destroy, inverse_of: :conversation
    has_many :tool_calls, through: :messages
    has_many :runs, class_name: 'AIAssistant::Run', dependent: :delete_all, inverse_of: :conversation

    enum :status, STATUSES.index_by(&:itself)

    validates :surface_key, :locale, presence: true

    # A failed turn's calls awaiting the user can't be decided on anymore.
    def fail_turn!(error_code)
      transaction do
        expire_calls_awaiting_user!
        close_cut_off_tool_calls!
        update!(status: 'failed', last_error_code: error_code)
      end
    end

    # Calls still pending when a turn ends never ran: the tool-call limit or a stopped
    # worker cut the turn off before their tool did.
    def close_cut_off_tool_calls!
      tool_calls.pending.find_each { |tool_call| tool_call.update!(status: 'failed') }
    end

    # Gets the conversation out of a state that nothing would end anymore: a turn whose job
    # was lost, a decision whose request died, or calls awaiting the user nobody decided on.
    def recover_if_stuck!
      if running?
        if updated_at < TURN_TIMEOUT.ago
          fail_running_runs!
          fail_turn!('turn_timed_out')
        end
      elsif awaiting_user?
        recover_stuck_decisions!
      end
    end

    # A run whose job was killed never records why it stopped. The report builder's chat
    # fails its lost runs itself, see ReportBuilder::Report#recover_lost_runs!.
    def fail_running_runs!
      runs.running.update_all(stopped_because: 'failed', updated_at: Time.current)
    end

    # These calls can no longer be decided on: the model will see them as expired.
    def expire_calls_awaiting_user!
      transaction do
        tool_calls.awaiting_user.find_each do |tool_call|
          tool_call.update!(status: 'expired', result: { expired: true }.to_json)
        end
        update!(status: 'idle') if awaiting_user?
      end
    end

    private

    def recover_stuck_decisions!
      return unless tool_calls.where(status: ToolCall::UNDECIDED_STATUSES).none? ||
                    tool_calls.interrupted_approvals.exists? || tool_calls.overdue.exists?

      transaction do
        tool_calls.interrupted_approvals.find_each { |tool_call| tool_call.update!(status: 'failed') }
        expire_calls_awaiting_user! if tool_calls.overdue.exists?
        update!(status: 'idle') if tool_calls.where(status: ToolCall::UNDECIDED_STATUSES).none?
      end
    end
  end
end
