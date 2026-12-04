# frozen_string_literal: true

module ContentBuilder
  module LiveFigures
    module Figures
      module InputsWithOfficialResponse
        def self.call(projects)
          Inputs.ideas_and_proposals(projects).where('ideas.official_feedbacks_count > 0').count
        end
      end
    end
  end
end
