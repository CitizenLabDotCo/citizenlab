# frozen_string_literal: true

module Analysis
  module WebApi
    module V1
      # A manager auto-tagging the inputs of a phase from the input manager
      # (see AutoTagService).
      class AutoTagRunsController < ApplicationController
        include ListedInputs

        skip_after_action :verify_policy_scoped
        before_action :set_phase

        # The phase's latest run, if any.
        def show
          run = AutoTagRun.where(phase: @phase).order(created_at: :desc).first
          authorize(run || AutoTagRun.new(phase: @phase))

          run ? render(json: serialize(run)) : head(:no_content)
        end

        # Reads the listed inputs (see ListedInputs).
        def create
          auto_tagging_method = params.require(:auto_tag_run).require(:auto_tagging_method)
          authorize AutoTagRun.new(phase: @phase, background_task: AutoTaggingTask.new(auto_tagging_method:))
          return error(:auto_tagging_method, :inclusion) if AutoTagRun::AUTO_TAGGING_METHODS.exclude?(auto_tagging_method)
          return error(:base, :already_running) if AutoTagRun.running.exists?(phase: @phase)

          topics = @phase.project.input_topics.where(id: params[:auto_tag_run][:topic_ids] || [])
          if AutoTagService::LABEL_METHODS.include?(auto_tagging_method) && topics.empty?
            return error(:topic_ids, :blank)
          end
          if auto_tagging_method == 'few_shot_classification' && topics.any? { |topic| !topic.ideas_input_topics.by_people.exists? }
            return error(:topic_ids, :no_examples)
          end

          input_ids = listed_input_ids(@phase.project)
          return error(:base, :no_inputs) if input_ids.empty?

          analysis = MainAnalysisFinder.new(@phase).find_or_create(current_user)
          return error(:base, :no_analysis) if !analysis
          if AutoTagService::LABEL_METHODS.include?(auto_tagging_method) && AutoTagService.name_taken?(analysis, topics)
            return error(:topic_ids, :name_taken)
          end

          run = AutoTagService.start!(phase: @phase, user: current_user, auto_tagging_method:, input_ids:, analysis:, topics:)
          render json: serialize(run), status: :created
        end

        private

        def set_phase
          @phase = Phase.find(params[:phase_id])
        end

        def error(attribute, code)
          render json: { errors: { attribute => [{ error: code }] } }, status: :unprocessable_entity
        end

        def serialize(run)
          AutoTagRunSerializer.new(run, params: jsonapi_serializer_params).serializable_hash
        end
      end
    end
  end
end
