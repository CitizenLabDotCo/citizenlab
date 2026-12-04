# frozen_string_literal: true

module ContentBuilder
  module LiveFigures
    module Figures
      module EventsHeld
        def self.call(projects)
          Event.where(project: projects, end_at: ..Time.zone.now).count
        end
      end
    end
  end
end
