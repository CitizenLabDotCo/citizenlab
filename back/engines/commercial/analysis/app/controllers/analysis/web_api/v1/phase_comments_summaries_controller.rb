# frozen_string_literal: true

module Analysis
  module WebApi
    module V1
      # The AI summary of the comments on an input, from the input manager's
      # side panel. It is the comments summary of the analysis that covers the
      # input's phase (see MainAnalysisFinder), so the AI analysis screens
      # show the same summary.
      class PhaseCommentsSummariesController < ApplicationController
        skip_after_action :verify_policy_scoped # The analysis is authorized instead.
        before_action :set_phase

        def show
          analysis = MainAnalysisFinder.new(@phase).find
          raise ActiveRecord::RecordNotFound if !analysis

          authorize(analysis, :show?)
          input = analysis.inputs.find(params[:input_id])
          render json: serialize(latest_summary(analysis, input).first!)
        end

        def create
          analysis = MainAnalysisFinder.new(@phase).find_or_create(current_user)
          raise ActiveRecord::RecordNotFound if !analysis

          authorize(analysis, :show?)
          input = analysis.inputs.find(params[:input_id])
          if latest_summary(analysis, input).first&.background_task&.finished? == false
            render json: { errors: { base: [{ error: :previous_task_not_yet_finished }] } }, status: :unprocessable_entity
            return
          end

          summary = CommentsSummary.new(
            background_task: CommentsSummarizationTask.new(analysis:),
            comments_ids: input.comments.ids,
            idea: input
          )

          if summary.save
            SideFxBackgroundTaskService.new.after_create(summary.background_task, current_user)
            SideFxCommentsSummaryService.new.after_create(summary, current_user)
            CommentsSummarizationJob.perform_later(summary)
            render json: serialize(summary), status: :created
          else
            render json: { errors: summary.errors.details }, status: :unprocessable_entity
          end
        end

        private

        def set_phase
          @phase = Phase.find(params[:phase_id])
        end

        def latest_summary(analysis, input)
          CommentsSummary
            .joins(:background_task)
            .where(background_task: { analysis: }, idea_id: input.id)
            .order(created_at: :desc)
        end

        def serialize(summary)
          CommentsSummarySerializer.new(
            summary,
            params: jsonapi_serializer_params,
            include: [:background_task]
          ).serializable_hash
        end
      end
    end
  end
end
