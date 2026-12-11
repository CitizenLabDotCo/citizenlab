# frozen_string_literal: true

# When a manager last corrected a survey response's answers. The changes
# themselves are kept as `answers_changed` activities.
class AddEditedByManagerAtToIdeas < ActiveRecord::Migration[7.2]
  def change
    add_column :ideas, :edited_by_manager_at, :datetime
  end
end
