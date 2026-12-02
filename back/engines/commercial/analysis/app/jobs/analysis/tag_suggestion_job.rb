# frozen_string_literal: true

module Analysis
  class TagSuggestionJob < ApplicationJob
    # A manager waits for the result, like for auto-tagging.
    self.priority = 45

    def run(tag_suggestion_run)
      TagSuggestionService.new(tag_suggestion_run).execute
    end
  end
end
