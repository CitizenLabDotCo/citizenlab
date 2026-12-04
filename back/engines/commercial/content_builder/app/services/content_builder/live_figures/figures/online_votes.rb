# frozen_string_literal: true

module ContentBuilder
  module LiveFigures
    module Figures
      # Only phases that have ended: visitors see a phase's vote total once it is over,
      # so a live figure must not show a running total.
      module OnlineVotes
        def self.call(projects)
          Phase.where(project: projects, end_at: ..Time.zone.now).sum(:votes_count)
        end
      end
    end
  end
end
