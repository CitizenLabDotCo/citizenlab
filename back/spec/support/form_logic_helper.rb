# frozen_string_literal: true

module FormLogicHelper
  # Writes v1 logic for one field into its form's rows, without saving the field: logic the field
  # would refuse (an input type that doesn't support logic, a stale target) is kept as far as the
  # rows can hold it, as for data saved by older releases.
  def store_v1_logic(field, logic)
    field.logic = logic
    FormLogic::Store.write_field_v1!(field)
    field.reload
  end
end
