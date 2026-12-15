# frozen_string_literal: true

module Analysis
  module WebApi
    module V1
      # The main analysis of a phase (see MainAnalysisFinder): the analysis
      # whose tags Auto-tag sets from the input manager, as Ask AI uses it.
      class PhaseMainAnalysesController < ApplicationController
        skip_after_action :verify_policy_scoped
        before_action :set_phase

        def show
          render json: serialize(MainAnalysisFinder.new(@phase).find)
        end

        # Creates the analysis the way the AI analysis screens do.
        def create
          analysis = MainAnalysisFinder.new(@phase).find_or_create(current_user)
          return render json: { errors: { base: [{ error: :no_analysis }] } }, status: :unprocessable_entity if !analysis

          render json: serialize(analysis)
        end

        private

        def set_phase
          @phase = Phase.find(params[:phase_id])
          authorize @phase, policy_class: PhaseMainAnalysisPolicy
        end

        def serialize(analysis)
          { data: analysis && { id: analysis.id, type: 'analysis' } }
        end
      end
    end
  end
end
