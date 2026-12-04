# frozen_string_literal: true

module ContentBuilder
  module LiveFigures
    module Figures
      # Published projects that are not finished, so open and finished never overlap.
      # Published follows scheduled publication changes.
      module ProjectsOpen
        def self.call(projects)
          Project
            .where(id: projects)
            .where(admin_publication: AdminPublication.published)
            .where.not(id: ProjectsFinished.finished(projects).select(:id))
            .count
        end
      end
    end
  end
end
