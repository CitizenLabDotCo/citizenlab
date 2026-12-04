# frozen_string_literal: true

class FormLogicService
  def initialize(fields)
    @fields = fields
    @field_index = fields.index_by(&:id)
    @option_index = fields.flat_map(&:options).index_by(&:id)
  end

  # New options are referenced from logic by their temp_id until they are saved.
  def replace_temp_ids!(option_temp_ids_to_ids_mapping)
    fields.each do |field|
      next if field.logic.blank?

      # Keys the walker does not know are kept, so the structure validation still sees them.
      logic = field.logic.merge(FormLogic::ReferenceWalker.remap(field.logic, option_temp_ids_to_ids_mapping))
      remove_impossible_rules!(field, logic) unless field.page?
      field.logic = logic
    end
  end

  def valid?
    jumps_valid = fields.inject(true) do |all_valid, field|
      next all_valid unless field.logic?

      field_valid = if field.page?
        valid_page_logic_structure?(field) && valid_next_page?(field)
      else
        valid_field_logic_structure?(field) && valid_rules?(field)
      end
      all_valid && field_valid
    end
    valid_display? && jumps_valid
  end

  private

  attr_reader :fields, :field_index, :option_index

  # A display condition is in the engine's format, so the engine validates it.
  def valid_display?
    logic = fields.each_with_object({}) do |field, display_logic|
      display_logic[field.id] = field.logic.slice('display') if field.logic.key?('display')
    end
    return true if logic.empty?

    FormLogic::Validator.new(fields, logic).call.each do |field_id, errors|
      errors.each do |error|
        field_index[field_id].errors.add(:logic, error[:error], **error.slice(:path, :value), message: "has an invalid display condition at #{error[:path]}")
      end
    end.empty?
  end

  def valid_field_logic_structure?(field)
    logic = field.logic
    if (logic.keys - %w[rules display]).empty? && logic['rules'].is_a?(Array)
      all_rules_are_valid = logic['rules'].all? do |rule|
        rule.keys == %w[if goto_page_id]
      end
      return true if all_rules_are_valid
    end
    return true if logic.keys == ['display']

    add_invalid_structure_error(field)
    false
  end

  def valid_page_logic_structure?(field)
    return true if (field.logic.keys - %w[next_page_id display]).empty?

    add_invalid_structure_error(field)
    false
  end

  def valid_next_page?(field)
    return true unless field.logic.key?('next_page_id')

    target_id = field.logic['next_page_id']

    # Order is important here, because `target_after_source?` and `target_is_page?`
    # rely on `valid_next_page_id?` to return true. In those methods,
    # `field_index[target_id]` will always return a field.
    valid_next_page_id?(target_id, field) && target_after_source?(target_id, field) && target_is_page?(target_id, field)
  end

  def valid_rules?(field)
    Array(field.logic['rules']).all? do |rule|
      target_id = rule['goto_page_id'] # Present because we passed the `valid_field_logic_structure?` check.

      # Order is important here, because `target_after_source?` and `target_is_page?`
      # rely on `valid_goto_page_id?` to return true. In those methods,
      # `field_index[target_id]` will always return a field.
      valid_goto_page_id?(target_id, field) && target_after_source?(target_id, field) && target_is_page?(target_id, field)
    end
  end

  def valid_next_page_id?(next_page_id, field)
    return true if field_index.key? next_page_id

    add_invalid_next_page_id_error(field, next_page_id)
    false
  end

  def valid_goto_page_id?(target_id, field)
    return true if field_index.key? target_id

    add_invalid_goto_page_id_error(field, target_id)
    false
  end

  def target_after_source?(target_id, source_field)
    target_field = field_index[target_id]
    return true if target_field.ordering > source_field.ordering

    add_target_before_source_not_allowed_error(source_field, target_id)
    false
  end

  def target_is_page?(target_id, field)
    target_field = field_index[target_id]
    return true if target_field.page?

    add_only_page_allowed_as_target_error(field, target_id)
    false
  end

  def add_invalid_structure_error(field)
    field.errors.add(:logic, :invalid_structure, message: 'has invalid structure')
  end

  def add_invalid_goto_page_id_error(field, target_id)
    field.errors.add(
      :logic,
      :invalid_goto_page_id,
      message: 'has invalid goto_page_id',
      value: target_id
    )
  end

  def add_invalid_next_page_id_error(field, target_id)
    field.errors.add(
      :logic,
      :invalid_next_page_id,
      message: 'has invalid next_page_id',
      value: target_id
    )
  end

  def add_target_before_source_not_allowed_error(field, target_id)
    field.errors.add(
      :logic,
      :target_before_source_not_allowed,
      message: 'has target before source',
      value: target_id
    )
  end

  def add_only_page_allowed_as_target_error(field, target_id)
    field.errors.add(
      :logic,
      :only_page_allowed_as_target,
      message: 'has target that is not a page',
      value: target_id
    )
  end

  # Remove rules on answers the question can't have, such as deleted options or values above the scale maximum
  def remove_impossible_rules!(field, logic)
    allowed_if_values = allowed_if_values(field)
    logic['rules'].reject! { |rule| allowed_if_values.exclude?(rule['if']) } if allowed_if_values && logic['rules'].is_a?(Array)
  end

  def allowed_if_values(field)
    answer_values = if field.supports_options?
      field.options.pluck(:id)
    elsif field.supports_linear_scale?
      (1..field.maximum).to_a
    end
    return unless answer_values

    answer_values << 'any_other_answer'
    answer_values << 'no_answer' unless field.required?
    answer_values
  end
end
