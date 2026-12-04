# frozen_string_literal: true

module ContentBuilder
  module LiveFigures
    module Figures
      # All phases: votes entered by hand are already public while a phase runs.
      module OfflineVotes
        def self.call(projects)
          Phase.where(project: projects).sum(:manual_votes_count)
        end
      end
    end
  end
end
