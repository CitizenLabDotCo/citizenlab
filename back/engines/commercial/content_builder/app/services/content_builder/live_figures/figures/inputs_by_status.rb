# frozen_string_literal: true

module ContentBuilder
  module LiveFigures
    module Figures
      # Keyed by status code, not by the platform's own status names, so a widget can ask
      # for the same status on any platform. All custom statuses share the code "custom".
      module InputsByStatus
        def self.call(projects)
          Inputs.ideas_and_proposals(projects).joins(:idea_status).group('idea_statuses.code').count
        end
      end
    end
  end
end
