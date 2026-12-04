# frozen_string_literal: true

module ContentBuilder
  module LiveFigures
    module Figures
      module Proposals
        def self.call(projects)
          Inputs.proposals(projects).count
        end
      end
    end
  end
end
