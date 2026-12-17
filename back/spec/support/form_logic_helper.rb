# frozen_string_literal: true

module FormLogicHelper
  # Writes engine logic, keyed by the id of the page or question it belongs to, into the form's
  # rows next to the logic already there, without validating or saving any field: logic the
  # builder would refuse is kept as far as the rows can hold it, as for data saved by older
  # releases.
  def store_logic(form, logic)
    fields = CustomField.where(resource: form).includes(:options).order(:ordering).to_a
    FormLogic::Store.write!(form, fields, FormLogic::Store.read(form).merge(logic.deep_stringify_keys))
    form.reload
  end

  # Writes the logic of one page or question (an empty hash removes it), like store_logic.
  def store_field_logic(field, logic)
    store_logic(field.resource, field.id => logic)
    field.reload
  end

  # The form's jumps, next pages and field rules.
  def logic_rows(form)
    [FormLogicJump, FormLogicNextPage, FormLogicFieldRule].flat_map { |model| model.where(form_id: form.id).to_a }
  end

  # The condition that `field` matches `op` and `value`, to put in a group.
  def logic_condition(field, op, value = nil)
    condition = { 'field' => field.id, 'op' => op.to_s }
    condition['value'] = value unless value.nil?
    condition
  end

  # A page's jump to `goto` (a page or 'end') when `field` matches `op` and `value`.
  def jump(field, op, value = nil, goto:)
    { 'when' => { 'all' => [logic_condition(field, op, value)] }, 'goto' => goto.respond_to?(:id) ? goto.id : goto }
  end

  # A page's jump on the answer to one statement of a matrix, like jump.
  def statement_jump(statement, op, value = nil, goto:)
    result = jump(statement.custom_field, op, value, goto:)
    condition = result['when']['all'].first
    result['when'] = { 'all' => [{ 'field' => statement.custom_field_id, 'statement' => statement.id }.merge(condition.except('field'))] }
    result
  end
end
