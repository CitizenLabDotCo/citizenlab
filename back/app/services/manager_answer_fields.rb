# frozen_string_literal: true

# The survey questions whose answers a manager can type in, both when
# correcting a response and when adding one received offline. Other question
# types (files, maps, rankings, ...) are left to the respondent or the importer.
class ManagerAnswerFields
  INPUT_TYPES = %w[select multiselect rating linear_scale sentiment_linear_scale text multiline_text].freeze

  def initialize(custom_form)
    @custom_form = custom_form
  end

  # `answers` maps answer keys to values; nil values are ignored. Required
  # questions are not enforced, as for a respondent's own submission.
  def validate!(answers)
    not_editable = answers.keys - keys
    raise ApiError.new(:not_editable, field: :answers, keys: not_editable) if not_editable.any?

    errors = CustomFieldValuesValidationService.new.json_schema_validation_errors(fields, answers.compact)
    raise ApiError.new(:invalid, field: :answers, details: errors) if errors.any?

    off_scale = fields.select { |field| off_scale?(field, answers[field.key]) }.map(&:key)
    raise ApiError.new(:invalid, field: :answers, keys: off_scale) if off_scale.any?
  end

  def fields
    @fields ||= (@custom_form&.custom_fields || CustomField.none)
      .enabled
      .where(input_type: INPUT_TYPES)
      .includes(:options)
      .to_a
  end

  # An "Other" option's free text is stored under its own key.
  def keys
    fields.flat_map do |field|
      field.includes_other_option? ? [field.key, "#{field.key}_other"] : [field.key]
    end
  end

  private

  # The schema does not check that a scale answer is on the scale.
  def off_scale?(field, value)
    return false if !value.is_a?(Integer) || !field.input_type.in?(%w[rating linear_scale sentiment_linear_scale])

    !value.between?(1, field.maximum || value)
  end
end
