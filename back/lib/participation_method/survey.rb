# frozen_string_literal: true

module ParticipationMethod
  class Survey < Base
    def self.method_str
      'survey'
    end

    # A paused flag left over from a previous method would silently block responses.
    def assign_defaults_for_phase
      phase.submission_enabled = true unless phase.submission_enabled_changed?
    end

    def supports_permitted_by_everyone?
      true
    end
  end
end
