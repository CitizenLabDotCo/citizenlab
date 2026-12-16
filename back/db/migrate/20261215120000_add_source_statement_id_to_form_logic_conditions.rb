# frozen_string_literal: true

# A condition on a matrix question names the statement whose answer it checks.
class AddSourceStatementIdToFormLogicConditions < ActiveRecord::Migration[7.2]
  def change
    # The logic tables are small (only survey logic), so the index and foreign key are added in
    # one go.
    safety_assured do
      add_reference :form_logic_conditions, :source_statement, type: :uuid, null: true, index: true,
        foreign_key: { to_table: :custom_field_matrix_statements, on_delete: :restrict }
    end
  end
end
