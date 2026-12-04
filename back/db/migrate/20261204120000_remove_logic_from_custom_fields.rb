# frozen_string_literal: true

# Survey logic is in the form_logic_* tables (FormLogic::Store). The release before this one no
# longer reads or writes the column (`ignored_columns`), so no running code knows about it.
#
# NOTE: `down` restores the column but not its values.
class RemoveLogicFromCustomFields < ActiveRecord::Migration[7.2]
  def change
    safety_assured { remove_column :custom_fields, :logic, :jsonb, default: {}, null: false }
  end
end
