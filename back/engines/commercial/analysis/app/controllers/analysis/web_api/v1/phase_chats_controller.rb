# frozen_string_literal: true

module Analysis
  module WebApi
    module V1
      # A manager's own chats with AI about the inputs of a phase.
      class PhaseChatsController < ApplicationController
        # Enough to find a recent chat, while the menu stays short.
        MAX_LISTED = 30

        skip_after_action :verify_policy_scoped, only: %i[index]

        # The latest first.
        def index
          phase = Phase.find(params[:phase_id])
          authorize phase, policy_class: PhaseQuestionPolicy
          chats = Chat.where(phase:, user: current_user).where.associated(:questions).distinct
            .includes(:questions).order(updated_at: :desc).limit(MAX_LISTED)

          render json: PhaseChatSerializer.new(chats, params: jsonapi_serializer_params).serializable_hash
        end
      end
    end
  end
end
