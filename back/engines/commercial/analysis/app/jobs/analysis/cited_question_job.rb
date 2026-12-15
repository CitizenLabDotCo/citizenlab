# frozen_string_literal: true

module Analysis
  class CitedQuestionJob < ApplicationJob
    # A manager waits for the answer, like for other questions.
    self.priority = 45

    # The chat, and with it the question, may be deleted before the answer comes.
    discard_on ActiveJob::DeserializationError

    def run(question, phase, locale)
      @question = question
      service = CitedQuestionService.new(question, phase:, locale:)
      # Word, spreadsheet and slides files are read as the PDF made of them
      # when they were uploaded.
      raise LLM::PreviewPendingError if !service.files_ready?

      service.execute
    end

    def handle_error(error)
      @error = error # For `expire`.

      case error
      when LLM::PreviewPendingError then retry_in(15.seconds)
      else super
      end
    end

    # The answer will not come: the question says so instead of waiting.
    def expire
      @question.background_task.set_failed!(@error)
      super
    end
  end
end
