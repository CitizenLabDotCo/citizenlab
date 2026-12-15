# frozen_string_literal: true

module Analysis
  module WebApi
    module V1
      # A manager's own chats with AI about the inputs of a phase, and the
      # phase's moved chats, which every manager of the phase reads (see Chat).
      class PhaseChatsController < ApplicationController
        skip_after_action :verify_policy_scoped, only: %i[index]

        # The latest first. Moves the questions and summaries of the AI
        # analysis screens that were not moved yet first, so a platform needs
        # no task run to see them.
        def index
          phase = Phase.find(params[:phase_id])
          authorize phase, policy_class: PhaseQuestionPolicy
          move_insights(phase)

          # Each kind has its own limit, so moved chats never push out own ones.
          own = Chat.where(phase:, user: current_user, id: Question.select(:chat_id))
          moved = Chat.where(phase:).moved
          ids = [own, moved].flat_map { |chats| chats.order(updated_at: :desc).limit(ChatsController::MAX_LISTED).pluck(:id) }
          chats = Chat.where(id: ids).includes(phase: :project, moved_from_insight: :insightable).order(updated_at: :desc)

          render json: PhaseChatSerializer.new(chats, params: jsonapi_serializer_params).serializable_hash
        end

        private

        # Never fails the list: what is not moved now is moved on a next list.
        def move_insights(phase)
          MoveInsightsToChatsService.for_phase(phase).move!
        rescue StandardError => e
          ErrorReporter.report(e, extra: { phase_id: phase.id })
        end
      end
    end
  end
end
