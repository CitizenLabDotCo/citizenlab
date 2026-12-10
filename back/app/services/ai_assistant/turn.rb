# frozen_string_literal: true

module AIAssistant
  # One turn of a conversation: replays the stored messages to the model, lets it call tools,
  # and stores what it does as a run. The turn ends with a reply, or with calls that wait for
  # the user's decision.
  class Turn
    # Stops RubyLLM's loop from a callback, which has no other way to end it.
    class RoundCapReachedError < StandardError; end

    # Calls to the model in one turn. Each call sends the whole conversation again, so rounds,
    # not tool calls, are what a turn costs.
    MAX_ROUNDS = 10
    MAX_OUTPUT_TOKENS = 16_000
    AWAITING_APPROVAL_TEXT = 'Sent to the user, who will approve or reject it.'
    ATTACHMENTS_ONLY_TEXT = 'See the attached document(s).'
    ATTACHMENTS_REMOVED_TEXT = 'One or more attached documents are no longer available.'
    # Bedrock refuses two user turns in a row, which happens when a turn failed or its
    # waiting calls expired before the user wrote again.
    NO_REPLY_TEXT = '(No reply.)'
    # Why a run started: the user wrote, or decided on the calls the previous run waited for.
    MESSAGE_KIND = 'message'
    DECISION_KIND = 'decision'

    attr_reader :conversation

    def initialize(conversation)
      @conversation = conversation
      @user = conversation.user
      @surface = Surface.for(conversation)
      @reply_tool_calls = {}
      @usage = Hash.new(0)
      @stopped_because = 'failed'
    end

    def run
      conversation.fail_running_runs!

      unless @surface.available?
        conversation.fail_turn!('surface_unavailable')
        return
      end

      unless ended?
        @rounds = rounds_used
        # Only when a worker stopped while the calls of the last round ran.
        raise RoundCapReachedError if @rounds >= MAX_ROUNDS

        llm = LLMSelector.new.llm_class_for_use_case('ai_assistant').new
        @run_record = conversation.runs.create!(kind: run_kind, model: llm.model)
        chat = build_chat(llm)
        replay(chat)
        chat.complete
        @stopped_because = 'done'
      end
      finish
    rescue RoundCapReachedError
      @stopped_because = 'round_cap'
      conversation.fail_turn!('too_many_rounds')
    ensure
      record_run
    end

    # Read-only tools run right away, as the conversation's user. Write tools never run here:
    # the call is stored to await approval and the turn stops, until the user approves or
    # rejects it (see ToolCallDecider).
    def handle_tool_call(tool, args)
      arguments = args.except(*tool.pinned.keys)

      if tool.read_only?
        run_read_tool(tool, arguments)
      else
        request_approval(tool, arguments)
      end
    end

    # Questions wait for the user like write calls do; their answers become the call's result.
    def ask_user(arguments)
      error = AskUserTool.validation_error(arguments)
      return refuse_call(arguments, error) if error

      @current_tool_call.update!(status: 'awaiting_user', arguments:)
      RubyLLM::Tool::Halt.new(AskUserTool::ASKED_TEXT)
    end

    private

    # The turn already ended, with a reply or with calls awaiting the user, but the worker
    # stopped before saving the status.
    def ended?
      return true if conversation.tool_calls.awaiting_user.exists?

      last_message = conversation.messages.last
      last_message.assistant? && last_message.tool_calls.none?
    end

    # A retried job continues the turn, so the replies of the attempts before it count too.
    def rounds_used
      conversation.messages.assistant.where(created_at: conversation.turn_started_at..).count
    end

    def run_kind
      conversation.messages.last.user? ? MESSAGE_KIND : DECISION_KIND
    end

    def build_chat(llm)
      llm.chat_context
        .chat(model: llm.model, **llm.chat_options)
        .with_instructions(@surface.system_prompt(locale: conversation.locale))
        .with_tools(*@surface.llm_tools(self))
        .with_params(inferenceConfig: { maxTokens: MAX_OUTPUT_TOKENS })
        .after_message { |message| persist(message) }
        .before_tool_call { |tool_call| @current_tool_call = @reply_tool_calls.fetch(tool_call.id) }
    end

    def replay(chat)
      user_turn_open = false

      conversation.messages.includes(:tool_calls).each do |message|
        if message.user?
          chat.add_message(role: :assistant, content: NO_REPLY_TEXT) if user_turn_open
          chat.add_message(role: :user, content: user_content(message))
          user_turn_open = true
        else
          tool_calls = message.tool_calls.to_a
          next if message.content.blank? && tool_calls.empty?

          chat.add_message(role: :assistant, content: message.content, tool_calls: llm_tool_calls(tool_calls))
          tool_calls.each do |tool_call|
            chat.add_message(role: :tool, content: tool_call.result_for_llm, tool_call_id: tool_call.tool_use_id)
          end
          # Tool results are sent to the model as a user turn.
          user_turn_open = tool_calls.any?
        end
      end
    end

    def user_content(message)
      # The consent to share a file with AI can be withdrawn after it was attached.
      files = message.files.where(ai_processing_allowed: true).to_a
      pdfs, text_files = files.partition { |file| ::File.extname(file.name).downcase == '.pdf' }
      text = [message.content.presence, attachments_note(message, files), *text_files.map { |file| file_text(file) }].compact.join("\n\n")
      content = RubyLLM::Content.new(text)
      pdfs.each_with_index do |file, index|
        # Not the file's own name: Bedrock limits the characters of document names.
        content.add_attachment(StringIO.new(file.content.read), filename: "document-#{message.position}-#{index + 1}.pdf")
      end
      content
    end

    def attachments_note(message, files)
      if files.size < message.file_ids.uniq.size
        ATTACHMENTS_REMOVED_TEXT
      elsif message.content.blank?
        ATTACHMENTS_ONLY_TEXT
      end
    end

    # RubyLLM treats the content of attachments as binary, which breaks on non-ASCII text, so
    # text files go into the message itself.
    def file_text(file)
      body = file.content.read.dup.force_encoding(Encoding::UTF_8).gsub('</document>', '&lt;/document&gt;')
      "<document name=#{file.name.to_json}>\n#{body}\n</document>"
    end

    def llm_tool_calls(tool_calls)
      return nil if tool_calls.empty?

      tool_calls.to_h do |tool_call|
        [
          tool_call.tool_use_id,
          RubyLLM::ToolCall.new(id: tool_call.tool_use_id, name: tool_call.name, arguments: tool_call.arguments)
        ]
      end
    end

    def persist(message)
      case message.role
      when :assistant then persist_assistant_message(message)
      when :tool
        persist_tool_result(message)
        stop_before_next_round!
      end
    end

    def persist_assistant_message(message)
      @rounds += 1
      add_usage(message)

      conversation.transaction do
        record = @run_record.append_message!(
          role: 'assistant',
          content: text_of(message.content),
          input_tokens: message.input_tokens,
          output_tokens: message.output_tokens,
          author: @user
        )

        @reply_tool_calls = (message.tool_calls || {}).transform_values do |tool_call|
          record.tool_calls.create!(
            tool_use_id: tool_call.id,
            name: tool_call.name,
            arguments: tool_call.arguments || {},
            status: 'pending'
          )
        end
      end
    end

    def run_read_tool(tool, arguments)
      result = tool.call(@user, arguments.merge(tool.pinned))
      @current_tool_call.update!(status: result.error ? 'failed' : 'auto_executed', arguments:, result: result.text)
      result.text
    end

    def request_approval(tool, arguments)
      pinned = tool.pinned.compact
      error = @surface.write_call_error(tool, conversation) || tool.validation_error(@user, arguments.merge(pinned))
      return refuse_call(arguments, error) if error

      @current_tool_call.update!(status: 'awaiting_user', arguments:, pinned_arguments: pinned)
      RubyLLM::Tool::Halt.new(AWAITING_APPROVAL_TEXT)
    end

    # Sent back to the model, so it fixes the call before the user is asked.
    def refuse_call(arguments, error)
      text = "Error: #{error}"
      @current_tool_call.update!(status: 'failed', arguments:, result: text)
      text
    end

    # The tools store their own results. A call still pending here never reached a tool,
    # e.g. because the model asked for a tool that doesn't exist.
    def persist_tool_result(message)
      tool_call = @reply_tool_calls[message.tool_call_id]
      return unless tool_call&.pending?

      tool_call.update!(status: 'failed', result: text_of(message.content))
    end

    # RubyLLM calls the model again once every call of a reply has run, unless one of them
    # waits for the user. Out of rounds, the turn stops there instead.
    def stop_before_next_round!
      return if @rounds < MAX_ROUNDS
      return if @reply_tool_calls.values.any? { |tool_call| tool_call.pending? || tool_call.awaiting_user? }

      raise RoundCapReachedError
    end

    def finish
      conversation.close_cut_off_tool_calls!
      if conversation.tool_calls.awaiting_user.exists?
        conversation.update!(status: 'awaiting_user', last_error_code: nil)
      else
        conversation.update!(status: 'idle', last_error_code: nil)
      end
    end

    # Under the same keys as the report builder's runs.
    def add_usage(message)
      @usage['input_tokens'] += message.input_tokens.to_i
      @usage['output_tokens'] += message.output_tokens.to_i
      @usage['cache_read_input_tokens'] += message.cache_read_tokens.to_i
      @usage['cache_write_input_tokens'] += message.cache_write_tokens.to_i
    end

    # Best effort: the turn's messages are already stored, and an error here would hide the
    # turn's own error, or fail a turn that worked.
    def record_run
      @run_record&.update!(usage: @usage, stopped_because: @stopped_because)
    rescue StandardError => e
      ErrorReporter.report(e, extra: { run_id: @run_record.id })
    end

    def text_of(content)
      content.is_a?(RubyLLM::Content) ? content.text : content&.to_s.presence
    end

    # What RubyLLM sees of a Tool. The turn decides what a call does.
    class LLMTool < RubyLLM::Tool
      def initialize(tool, turn)
        super()
        @tool = tool
        @turn = turn
      end

      def name = @tool.name
      def description = @tool.description
      def params_schema = @tool.llm_schema

      def execute(**args)
        @turn.handle_tool_call(@tool, args.deep_stringify_keys)
      end
    end
  end
end
