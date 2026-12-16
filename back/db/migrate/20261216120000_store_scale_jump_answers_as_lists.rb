# frozen_string_literal: true

# Jumps on a scale point used `eq` with one number; the builder now offers the same operators in
# jumps and display conditions, so a scale point is `one_of` with a list, as in display
# conditions. Only number questions keep `eq`.
class StoreScaleJumpAnswersAsLists < ActiveRecord::Migration[7.2]
  def up
    # The logic tables are small (only survey logic).
    safety_assured do
      execute <<~SQL.squish
        UPDATE form_logic_conditions
        SET operator = 'one_of', value = jsonb_build_array(form_logic_conditions.value), updated_at = NOW()
        FROM custom_fields
        WHERE custom_fields.id = form_logic_conditions.source_field_id
          AND form_logic_conditions.operator = 'eq'
          AND custom_fields.input_type <> 'number'
      SQL
    end
  end

  def down
    raise ActiveRecord::IrreversibleMigration
  end
end
