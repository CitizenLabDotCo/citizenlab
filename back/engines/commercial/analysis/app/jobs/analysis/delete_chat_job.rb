# frozen_string_literal: true

module Analysis
  # Destroys a deleted chat and its questions once it can no longer be
  # restored. `deleted_at` is the deletion this job was planned for: a chat
  # restored since, or deleted again later, is left for its own job.
  class DeleteChatJob < ApplicationJob
    def run(chat_id, deleted_at)
      chat = Chat.with_deleted.find_by(id: chat_id)
      return if chat&.deleted_at&.to_i != deleted_at

      chat.destroy!
    end
  end
end
