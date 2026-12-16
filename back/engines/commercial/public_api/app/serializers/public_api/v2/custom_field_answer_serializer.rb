# frozen_string_literal: true

class PublicApi::V2::CustomFieldAnswerSerializer < PublicApi::V2::BaseSerializer
  attributes :id,
    :answerable_id,
    :custom_field_id,
    :key,
    :value,
    :created_at,
    :updated_at

  attribute(:answerable_type) { classname_to_type(object.answerable_type) }

  # The chosen options as ids, in the order of the answer (the rank, for ranking
  # questions), so consumers can join answers to options directly.
  attribute(:custom_field_option_ids) { chosen_options.map(&:id) }

  # The answer as readable text, so consumers can list answers to all question
  # types in one column without joining to the options: option titles in the
  # requested locale, or the value itself when it is text or a number (date
  # answers are stored as YYYY-MM-DD text, so they are labelled too).
  attribute(:value_label) do
    if option_answer?
      chosen_options.map { multiloc_service.t(it.title_multiloc) }.join(', ').presence
    elsif object.value.is_a?(String) || object.value.is_a?(Numeric)
      object.value.to_s
    end
  end

  def chosen_options
    return [] unless option_answer?

    # answer_key, not key: domicile answers store the area id.
    @chosen_options ||= begin
      options_by_answer_key = object.custom_field.options.index_by(&:answer_key)
      Array.wrap(object.value).filter_map { options_by_answer_key[it] }
    end
  end

  def option_answer?
    field = object.custom_field
    field&.supports_options? && own_answer?(field)
  end

  # The _other and _follow_up companions reference the field too, but hold free
  # text. Registration questions asked in an input form are stored under a
  # prefixed key.
  def own_answer?(field)
    object.key == field.key || object.key == UserFieldsInFormService.prefix_key(field.key)
  end
end
