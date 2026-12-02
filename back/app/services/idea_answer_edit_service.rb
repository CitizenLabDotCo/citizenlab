# frozen_string_literal: true

# Lets a manager correct the answers of a submitted survey response. Each save
# that changes something is recorded as one `answers_changed` activity, with
# the old and new value of every changed answer and the optional reason.
#
# The activity is written directly instead of through LogActivityJob: it is
# saved in the same transaction as the answers, so the history can't miss a
# change, and it never reaches the notification, campaign or webhook triggers.
# The respondent is not told about the edit.
class IdeaAnswerEditService
  ACTION = 'answers_changed'
  EDITABLE_INPUT_TYPES = %w[select multiselect rating linear_scale sentiment_linear_scale text multiline_text].freeze

  def self.history(idea)
    Activity.where(item: idea, action: ACTION).includes(:user).order(acted_at: :desc)
  end

  def initialize(idea, user)
    @idea = idea
    @user = user
    @transition_service = CustomFieldValuesTransitionService.new
  end

  # `answers` maps answer keys to their new value; nil clears an answer. Keys
  # left out are kept. Returns the activity, or nil when nothing changed.
  def update!(answers, reason: nil)
    answers = answers.to_h.as_json
    validate!(answers)

    stored = @transition_service.custom_field_values(@idea)
    changes = answers.filter_map do |key, value|
      { 'key' => key, 'old' => stored[key], 'new' => value } if stored[key] != value
    end
    return if changes.empty?

    @transition_service.assign!(@idea, stored.merge(answers))
    @idea.edited_by_manager_at = Time.zone.now

    ActiveRecord::Base.transaction do
      raise ApiError.from_record(@idea) if !@idea.save

      Activity.create!(
        item: @idea,
        action: ACTION,
        user: @user,
        acted_at: @idea.edited_by_manager_at,
        project_id: @idea.project_id,
        payload: { 'changes' => changes, 'reason' => reason.presence }
      )
    end
  end

  private

  def validate!(answers)
    not_editable = answers.keys - editable_keys
    raise ApiError.new(:not_editable, field: :answers, keys: not_editable) if not_editable.any?

    errors = CustomFieldValuesValidationService.new.json_schema_validation_errors(editable_fields, answers.compact)
    raise ApiError.new(:invalid, field: :answers, details: errors) if errors.any?
  end

  def editable_fields
    @editable_fields ||= (@idea.custom_form&.custom_fields || CustomField.none)
      .enabled
      .where(input_type: EDITABLE_INPUT_TYPES)
      .includes(:options)
      .to_a
  end

  # An "Other" option's free text is stored under its own key.
  def editable_keys
    editable_fields.flat_map do |field|
      field.includes_other_option? ? [field.key, "#{field.key}_other"] : [field.key]
    end
  end
end
