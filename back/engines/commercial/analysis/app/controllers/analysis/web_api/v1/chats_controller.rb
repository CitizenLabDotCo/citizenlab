# frozen_string_literal: true

module Analysis
  module WebApi
    module V1
      # A manager's own chats with AI, in every phase they manage. A deleted
      # chat can be restored for Chat::RESTORABLE_FOR.
      class ChatsController < ApplicationController
        # Enough to find a recent chat, while the menu stays short.
        MAX_LISTED = 30

        before_action :set_chat, only: %i[update destroy]

        # The latest first.
        def index
          chats = policy_scope(Chat).where.associated(:questions).distinct
            .includes(phase: :project).order(updated_at: :desc).limit(MAX_LISTED)

          render json: serialize(chats)
        end

        # Renames the chat.
        def update
          if @chat.update(params.require(:chat).permit(:name))
            render json: serialize(@chat)
          else
            render json: { errors: @chat.errors.details }, status: :unprocessable_entity
          end
        end

        def destroy
          @chat.soft_delete!
          head :ok
        end

        def restore
          @chat = Chat.with_deleted.where.not(deleted_at: nil).find(params[:id])
          authorize @chat
          @chat.restore!

          render json: serialize(@chat)
        end

        private

        def set_chat
          @chat = Chat.find(params[:id])
          authorize @chat
        end

        def serialize(chats)
          PhaseChatSerializer.new(chats, params: jsonapi_serializer_params).serializable_hash
        end
      end
    end
  end
end
