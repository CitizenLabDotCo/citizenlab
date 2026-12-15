# frozen_string_literal: true

# One manager's correction of a survey response's answers: the old and new
# value of each changed answer, and why. The database deletes the rows with
# their response, as they hold answer values.
class IdeaAnswerEdit < ApplicationRecord
  belongs_to :idea
  belongs_to :user, optional: true

  validates :answer_changes, presence: true
end
