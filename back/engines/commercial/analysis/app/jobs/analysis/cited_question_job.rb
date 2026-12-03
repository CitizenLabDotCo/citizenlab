# frozen_string_literal: true

module Analysis
  class CitedQuestionJob < ApplicationJob
    # A manager waits for the answer, like for other questions.
    self.priority = 45

    def run(question, phase, locale)
      CitedQuestionService.new(question, phase:, locale:).execute
    end
  end
end
