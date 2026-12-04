# frozen_string_literal: true

module ContentBuilder
  module LiveFigures
    module Figures
      module Participants
        def self.call(projects)
          ParticipantsService.new.projects_participants_count(projects)
        end
      end
    end
  end
end
