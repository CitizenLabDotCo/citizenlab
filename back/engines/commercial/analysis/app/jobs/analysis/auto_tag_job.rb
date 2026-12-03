# frozen_string_literal: true

module Analysis
  class AutoTagJob < ApplicationJob
    # A manager waits for the result, like for auto-tagging.
    self.priority = 45

    def run(auto_tag_run)
      AutoTagService.new(auto_tag_run).execute
    end
  end
end
