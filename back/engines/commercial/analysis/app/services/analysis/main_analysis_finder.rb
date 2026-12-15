# frozen_string_literal: true

module Analysis
  # The analysis that covers all inputs of a phase, as the AI analysis screens
  # find it: the project's for ideation and voting, whose inputs share the
  # project's form, and the phase's own for the other methods. Analyses of one
  # survey question (with a main field) are left out.
  class MainAnalysisFinder
    PROJECT_SCOPED_METHODS = %w[ideation voting].freeze

    def initialize(phase)
      @phase = phase
    end

    def find
      scope.order(:created_at).first
    end

    # Created the way the AI analysis screens create it, with their example
    # tags. Returns nil when the form has no question an analysis can read.
    def find_or_create(user)
      find || create(user)
    end

    private

    def create(user)
      side_fx = SideFxAnalysisService.new
      analysis = Analysis.new(context_attributes)
      side_fx.before_create(analysis, user)
      return if !analysis.save

      side_fx.after_create(analysis, user)
      analysis
    end

    def scope
      Analysis.where(**context_attributes, main_custom_field_id: nil)
    end

    def context_attributes
      if @phase.participation_method.in?(PROJECT_SCOPED_METHODS)
        { project_id: @phase.project_id }
      else
        { phase_id: @phase.id }
      end
    end
  end
end
