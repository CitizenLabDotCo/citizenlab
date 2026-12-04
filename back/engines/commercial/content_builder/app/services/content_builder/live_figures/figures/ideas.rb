# frozen_string_literal: true

module ContentBuilder
  module LiveFigures
    module Figures
      module Ideas
        def self.call(projects)
          Inputs.ideas(projects).count
        end
      end
    end
  end
end
