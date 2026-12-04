# frozen_string_literal: true

module ContentBuilder
  module LiveFigures
    module Figures
      # The published inputs of a set of projects, split by type the way visitors see them.
      module Inputs
        module_function

        def published(projects)
          Idea.published.where(project: projects)
        end

        # Ideation inputs and voting options have no creation phase. Common Ground inputs
        # have one, but are public statements like ideas, so they count here too.
        def ideas(projects)
          inputs = published(projects)
          inputs.supports_idea.or(inputs.where(creation_phase: Phase.where(participation_method: 'common_ground')))
        end

        def proposals(projects)
          published(projects).supports_proposal
        end

        def survey_responses(projects)
          published(projects).supports_survey
        end

        # The inputs that carry a status and can get an official response.
        def ideas_and_proposals(projects)
          ideas(projects).or(proposals(projects))
        end
      end
    end
  end
end
