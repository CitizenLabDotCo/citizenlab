# frozen_string_literal: true

class InputReviewAIJob < ApplicationJob
  # A manager waits for the result, like for auto-tagging.
  self.priority = 45

  # The item goes when its phase is deleted.
  discard_on ActiveJob::DeserializationError

  def run(item)
    InputReviewAIService.new(item).execute
  end
end
