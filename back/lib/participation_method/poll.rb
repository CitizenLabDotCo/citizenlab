# frozen_string_literal: true

module ParticipationMethod
  class Poll < Base
    def self.method_str
      'poll'
    end

    # A paused flag left over from a previous method would silently block responses.
    def assign_defaults_for_phase
      phase.submission_enabled = true unless phase.submission_enabled_changed?
    end

    def phase_insights_class
      Insights::PollPhaseInsightsService
    end
  end
end
