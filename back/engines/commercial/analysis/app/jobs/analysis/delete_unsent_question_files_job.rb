# frozen_string_literal: true

module Analysis
  # Deletes the files managers uploaded for a question to AI but never sent,
  # once they can't be waiting in an open composer anymore. Sent files go
  # with their question (see Files::FileAttachment).
  class DeleteUnsentQuestionFilesJob < ApplicationJob
    self.priority = 90 # pretty low priority (lowest is 100)

    UNSENT_FOR = 24.hours

    def run
      Files::File.ai_question.where.missing(:files_projects, :attachments)
        .where(created_at: ...UNSENT_FOR.ago).find_each do |file|
        ErrorReporter.handle { file.destroy! }
      end
    end
  end
end
