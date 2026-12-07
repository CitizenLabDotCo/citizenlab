# frozen_string_literal: true

module ReportBuilder
  module LiveFigures
    module Figures
      module EventRegistrations
        def self.call(projects)
          Event.where(project: projects).sum(:attendees_count)
        end
      end
    end
  end
end
