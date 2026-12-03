# frozen_string_literal: true

# Deletes for good the survey responses that have been in the bin for longer
# than Idea::BIN_DAYS, through the usual destroy so everything tied to them goes too.
class DeleteExpiredBinnedIdeasJob < ApplicationJob
  self.priority = 90 # pretty low priority (lowest is 100)

  def run
    sidefx = SideFxIdeaService.new

    Idea.bin_expired.find_each(batch_size: 50) do |idea|
      ErrorReporter.handle do
        idea.destroy!
        sidefx.after_destroy(idea, nil)
      end
    end
  end
end
