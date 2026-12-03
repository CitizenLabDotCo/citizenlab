# frozen_string_literal: true

module FormLogicHelper
  # Puts `logic` in `custom_fields.logic`, as releases before the form_logic_* rows stored it,
  # and fills the rows from it, as the sync task did. Logic the rows can't hold (unknown pages
  # and options, unsupported input types) is dropped, as it was for production data.
  def store_legacy_logic(field, logic)
    CustomField.where(id: field.id).update_all(['logic = CAST(? AS jsonb)', logic.to_json])
    FormLogic::Store.sync_from_stored!(field.resource) if field.resource_type == 'CustomForm'
    field.reload
  end

  # What `custom_fields.logic` holds, without the rows.
  def stored_logic_column(field)
    CustomField.where(id: field.id).pick(Arel.sql('logic'))
  end
end
