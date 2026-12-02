# frozen_string_literal: true

class LikelySpamCheckJob < ApplicationJob
  queue_as :default

  # The input may be deleted before the job runs.
  discard_on ActiveJob::DeserializationError

  def run(idea)
    LikelySpamService.new.check!(idea)
  end
end
