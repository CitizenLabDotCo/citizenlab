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

  # The form's jumps and field rules.
  def logic_rows(form)
    FormLogicJump.where(form_id: form.id).to_a + FormLogicFieldRule.where(form_id: form.id).to_a
  end

  # A page's jump to `goto` (a page or 'end') when `field` matches `op` and `value`.
  def jump(field, op, value = nil, goto:)
    leaf = { 'field' => field.id, 'op' => op.to_s }
    leaf['value'] = value unless value.nil?
    { 'when' => leaf, 'goto' => goto.respond_to?(:id) ? goto.id : goto }
  end
end
