# frozen_string_literal: true

# Survey responses deleted from the manager wait in a bin for 30 days, so they
# can be restored, before they are deleted for good.
class AddDeletedAtToIdeas < ActiveRecord::Migration[7.2]
  def change
    add_column :ideas, :deleted_at, :datetime
    # Indexed like the other user references on ideas, for deleting a user.
    # Per-tenant tables are small, so the foreign key's short lock is fine.
    safety_assured do
      add_reference :ideas, :deleted_by, type: :uuid, foreign_key: { to_table: :users, on_delete: :nullify }
    end
  end
end
