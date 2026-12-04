# frozen_string_literal: true

module ContentBuilder
  module LiveFigures
    module Figures
      # Published comments, from the counter the project page shows.
      module Comments
        def self.call(projects)
          Project.where(id: projects).sum(:comments_count)
        end
      end
    end
  end
end
