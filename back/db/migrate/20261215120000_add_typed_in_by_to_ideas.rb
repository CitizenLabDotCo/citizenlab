# frozen_string_literal: true

# The manager who typed in a survey response received offline (paper, phone, ...).
# Indexed because deleting a user nullifies the ideas that point to it.
class AddTypedInByToIdeas < ActiveRecord::Migration[7.2]
  def change
    # Per-tenant tables are small, so the foreign key is added in this transaction.
    safety_assured do
      add_reference :ideas, :typed_in_by, type: :uuid, foreign_key: { to_table: :users }, index: true
    end
  end
end
