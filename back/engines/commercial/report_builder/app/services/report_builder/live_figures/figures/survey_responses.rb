# frozen_string_literal: true

module ReportBuilder
  module LiveFigures
    module Figures
      module SurveyResponses
        def self.call(projects)
          Inputs.survey_responses(projects).count
        end
      end
    end
  end
end
