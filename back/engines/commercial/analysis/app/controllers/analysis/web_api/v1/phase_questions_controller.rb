# frozen_string_literal: true

module Analysis
  module WebApi
    module V1
      # Questions to AI about the inputs a manager lists in the input manager.
      # They are stored as questions of the analysis that covers the phase, so
      # the AI analysis screens show them too, and questions asked there show
      # up here.
      class PhaseQuestionsController < ApplicationController
        include ListedInputs

        # Enough to scroll back through, while the list stays light.
        MAX_LISTED = 50

        skip_after_action :verify_policy_scoped, only: %i[index show]
        before_action :set_phase

        def index
          authorize @phase, policy_class: PhaseQuestionPolicy
          questions = questions_scope.includes(:background_task, :insight).order(created_at: :desc).limit(MAX_LISTED).reverse

          render json: serialize(questions)
        end

        def show
          authorize @phase, policy_class: PhaseQuestionPolicy
          question = questions_scope.find(params[:id])

          render json: serialize(question)
        end

        # Reads the listed inputs (see ListedInputs), at most the
        # CitedQuestionService::MAX_INPUTS most recent ones.
        def create
          authorize @phase, policy_class: PhaseQuestionPolicy

          input_ids = listed_input_ids(@phase.project)
          return render_error(:no_inputs) if input_ids.empty?

          analysis = MainAnalysisFinder.new(@phase).find_or_create(current_user)
          return render_error(:no_analysis) if !analysis

          question = create_question(analysis, input_ids.first(CitedQuestionService::MAX_INPUTS))
          SideFxQuestionService.new.after_create(question, current_user)
          CitedQuestionJob.perform_later(question, @phase, current_user.locale)

          render json: serialize(question, meta: { listed_count: input_ids.size }), status: :created
        end

        private

        def set_phase
          @phase = Phase.find(params[:phase_id])
        end

        def questions_scope
          analysis = MainAnalysisFinder.new(@phase).find
          Question.joins(:insight).where(insight: { analysis: analysis || Analysis.none })
        end

        def create_question(analysis, input_ids)
          Question.create!(
            background_task: QAndATask.new(analysis:),
            question: params.require(:question),
            q_and_a_method: CitedQuestionService::Q_AND_A_METHOD,
            insight_attributes: {
              analysis:,
              # The list's filters have no counterpart in the analysis filters,
              # so the question keeps the inputs it read instead.
              filters: {},
              inputs_ids: input_ids,
              custom_field_ids: {
                main_custom_field_id: analysis.main_custom_field_id,
                additional_custom_field_ids: analysis.additional_custom_field_ids
              }
            }
          )
        end

        def render_error(error)
          render json: { errors: { base: [{ error: }] } }, status: :unprocessable_entity
        end

        def serialize(questions, meta: nil)
          PhaseQuestionSerializer.new(questions, params: jsonapi_serializer_params, meta:).serializable_hash
        end
      end
    end
  end
end
