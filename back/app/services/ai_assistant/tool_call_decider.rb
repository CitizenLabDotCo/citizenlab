# frozen_string_literal: true

module AIAssistant
  # Applies the user's decision on a waiting tool call. An approved call runs as
  # the deciding user, through the tool's own authorization. Once every call of the turn is
  # decided, the conversation continues so the model can react to the outcome.
  #
  # Returns :ok, :busy (the conversation isn't waiting for a decision), :expired,
  # :not_awaiting_user (already decided), :needs_answers for an approval or rejection of
  # questions, or for answers :needs_approval, :invalid_answers or :too_long.
  class ToolCallDecider
    def initialize(tool_call, user)
      @tool_call = tool_call
      @user = user
      @conversation = tool_call.conversation
    end

    def approve!
      return :needs_answers if @tool_call.question?

      decide(approved: true, action: 'approved') { run_tool }
    end

    def reject!(reason = nil)
      return :needs_answers if @tool_call.question?

      reason = reason.presence
      decide(approved: false, action: 'rejected', reason:) do
        { result: { denied: true, reason: }.compact.to_json }
      end
    end

    # The answers to an ask_user call become its result, like the output of any other tool.
    def answer!(answers)
      return :needs_approval unless @tool_call.question?

      # Only a call the user can still decide on is sure to hold valid questions.
      undecidable = why_not_decidable
      return undecidable if undecidable
      return :invalid_answers unless valid_answers?(answers)
      return :too_long if answers_length(answers) > Message::MAX_CONTENT_LENGTH

      decide(approved: true, action: 'answered') { { status: 'executed', result: { answers: }.to_json } }
    end

    private

    def valid_answers?(answers)
      questions = @tool_call.arguments['questions'].index_by { |question| question['question'] }
      answered = answers.pluck('question')
      # Every question gets exactly one answer, which is empty if the user skipped it.
      return false unless answered.size == questions.size && answered.to_set == questions.keys.to_set

      answers.all? do |answer|
        question = questions[answer['question']]
        valid_answer?(answer['answer'], multi_select: question['multi_select'])
      end
    end

    # A multi-select question takes a list, so a comma in a written answer can't split it.
    # A skipped question has an empty answer: an empty list or an empty string.
    def valid_answer?(answer, multi_select:)
      if multi_select
        answer.is_a?(Array) && answer.all? { |text| non_blank_string?(text) }
      else
        answer == '' || non_blank_string?(answer)
      end
    end

    def non_blank_string?(value)
      value.is_a?(String) && value.present?
    end

    # Counts the answers only: the model wrote the questions.
    def answers_length(answers)
      answers.sum { |answer| Array(answer['answer']).sum(&:length) }
    end

    def decide(approved:, action:, reason: nil)
      undecidable = why_not_decidable
      return undecidable if undecidable
      return :not_awaiting_user unless claim(approved:, reason:)

      # Runs outside any transaction: the tool opens its own, which a surrounding one would
      # not roll back correctly.
      outcome = yield

      @conversation.with_lock do
        @tool_call.update!(outcome)
        continue_conversation if @conversation.awaiting_user? && @conversation.tool_calls.where(status: ToolCall::UNDECIDED_STATUSES).none?
      end

      log_activity(action)
      :ok
    end

    # Why the call can't be decided on now, or nil. A call waiting past its TTL expires here.
    def why_not_decidable
      return :expired if @tool_call.status == 'expired'
      return :busy unless @conversation.awaiting_user?
      return :not_awaiting_user unless @tool_call.awaiting_user?
      return unless @tool_call.expired?

      @conversation.with_lock { @conversation.expire_calls_awaiting_user! }
      :expired
    end

    # Claims the call for this decision. Returns whether it worked: false if someone decided on it first.
    def claim(approved:, reason:)
      claimed = ToolCall
        .where(id: @tool_call.id, status: 'awaiting_user')
        .update_all(
          status: approved ? 'approved' : 'rejected',
          decided_by_id: @user.id,
          decided_at: Time.current,
          reason:,
          updated_at: Time.current
        )
      @tool_call.reload
      claimed.positive?
    end

    def run_tool
      tool = surface.tool(@tool_call.name)
      return { status: 'failed', result: { error: 'This tool is no longer available.' }.to_json } unless tool
      return { status: 'failed', result: { error: 'stale_data' }.to_json } if surface.stale?(@tool_call)

      result = tool.call(@user, @tool_call.arguments.merge(@tool_call.pinned_arguments))
      { status: result.error ? 'failed' : 'executed', result: result.text }
    end

    def continue_conversation
      @conversation.update!(status: 'running', turn_started_at: Time.current)
      TurnJob.perform_later(@conversation)
    end

    def log_activity(action)
      LogActivityJob.perform_later(
        @tool_call,
        action,
        @user,
        @tool_call.decided_at.to_i,
        payload: { name: @tool_call.name, conversation_id: @conversation.id, status: @tool_call.status, reason: @tool_call.reason }.compact,
        project_id: surface.project_id,
        channel: 'ai_assistant'
      )
    end

    def surface
      @surface ||= Surface.for(@conversation)
    end
  end
end
