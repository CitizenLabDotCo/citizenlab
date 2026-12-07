# frozen_string_literal: true

module ReportBuilder
  module Composition
    # Writes a run's messages to the report's conversation as the composer produces
    # them, so a run that dies, or is still going, has left a record of what it did.
    #
    # Everything it writes is for the model alone: the prompts and the dozens of rounds
    # between them are not what the chat panel shows. The panel's own half of the
    # exchange — the admin's question, the closing reply — is written where it is asked
    # for, by the controller and the job that answer them.
    #
    # The text of a message becomes a message row, each tool call a tool call row, and
    # each tool result is filled in on the call it answers. Screenshots are not stored:
    # they cost thousands of tokens to replay and show a version of a chart that has
    # since been fixed or replaced.
    #
    # Best effort. A row that fails to write is reported and the run goes on: failing
    # minutes of paid work over bookkeeping would only mean doing it all again.
    class Recorder
      # @param run [AIAssistant::Run, nil] nothing is written without one (an eval run, say).
      # @param author [User, nil] who the run is for. Every message it writes is theirs.
      def initialize(run, author: nil)
        @run = run
        @author = author
        @tool_calls = {}
      end

      # @param message [Hash] as the composer keeps it (see Messages).
      # @param usage [#input_tokens, #output_tokens, nil] the provider's counts for the
      #   round that produced an assistant message.
      # @param replayed [Boolean] whether the next turn sends this back to the model.
      #   False for an errand the run ran on the side, such as a translation: it is
      #   worth keeping a record of, but it is not part of the conversation the model
      #   continues, and replaying it would send the whole report back as prose.
      # @return [AIAssistant::Message, nil] the row written, if one was.
      def record(message, usage: nil, replayed: true)
        return if @run.nil?

        if message[:role] == 'assistant'
          record_assistant(message, usage, replayed)
        else
          record_user(message, replayed)
        end
      rescue StandardError => e
        ErrorReporter.report(e, extra: { run_id: @run.id })
        nil
      end

      # Fills a result in on the call it answers.
      #
      # @param outcome [Hash] { text:, error: } as the composer's tools return it.
      def record_tool_result(tool_use_id, outcome)
        @tool_calls[tool_use_id]&.update!(
          status: outcome[:error] ? 'failed' : 'auto_executed',
          result: outcome[:text]
        )
      rescue StandardError => e
        ErrorReporter.report(e, extra: { run_id: @run&.id })
      end

      private

      def record_assistant(message, usage, replayed)
        row = append(
          role: 'assistant',
          content: Messages.assistant_text(message),
          displayed: false,
          replayed: replayed,
          input_tokens: token_count(usage, :input_tokens),
          output_tokens: token_count(usage, :output_tokens)
        )

        record_tool_calls(row, message)
        row
      end

      def record_tool_calls(row, message)
        Messages.tool_calls(message).each do |call|
          @tool_calls[call[:id]] = row.tool_calls.create!(
            tool_use_id: call[:id],
            name: call[:name],
            arguments: call[:input] || {},
            status: 'pending'
          )
        end
      end

      # A user message from the composer is the results of the calls just made, a
      # prompt, or both.
      def record_user(message, replayed)
        message[:content].each do |block|
          result = block[:tool_result]
          next if result.nil?

          record_tool_result(
            result[:tool_use_id],
            error: result[:status] == 'error',
            text: result[:content].filter_map { |part| part[:text] }.join("\n")
          )
        end

        text = message[:content].filter_map { |block| block[:text] }.join("\n")
        text.present? ? append(role: 'user', content: text, displayed: false, replayed: replayed) : nil
      end

      def append(**attributes)
        @run.append_message!(author: @author, **attributes)
      end

      def token_count(usage, field)
        usage.respond_to?(field) ? usage.public_send(field).to_i : nil
      end
    end
  end
end
