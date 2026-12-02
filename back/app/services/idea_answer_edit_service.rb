# frozen_string_literal: true

# Lets a manager correct the answers of a submitted survey response. Each save
# that changes something is recorded as one IdeaAnswerEdit, in the same
# transaction as the answers. Nothing is logged as an activity, so no
# notification, campaign or webhook fires: the respondent is not told.
class IdeaAnswerEditService
  def self.history(idea)
    IdeaAnswerEdit.where(idea: idea).includes(:user).order(created_at: :desc)
  end

  def initialize(idea, user)
    @idea = idea
    @user = user
    @transition_service = CustomFieldValuesTransitionService.new
  end

  # `answers` maps answer keys to their new value; nil clears an answer. Keys
  # left out are kept. Returns the IdeaAnswerEdit, or nil when nothing changed.
  def update!(answers, reason: nil)
    answers = answers.to_h.as_json
    ManagerAnswerFields.new(@idea.custom_form).validate!(answers)

    stored = @transition_service.custom_field_values(@idea)
    changes = answers.filter_map do |key, value|
      { 'key' => key, 'old' => stored[key], 'new' => value } if stored[key] != value
    end
    return if changes.empty?

    @transition_service.assign!(@idea, stored.merge(answers))
    @idea.edited_by_manager_at = Time.zone.now

    ActiveRecord::Base.transaction do
      raise ApiError.from_record(@idea) if !@idea.save

      IdeaAnswerEdit.create!(
        idea: @idea,
        user: @user,
        answer_changes: changes,
        reason: reason.presence,
        created_at: @idea.edited_by_manager_at
      )
    end
  end
end
