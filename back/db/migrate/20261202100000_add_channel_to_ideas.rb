# frozen_string_literal: true

# Records the channel an input came in through. Imported inputs take theirs from
# the type of the imported file; everything else was given online.
class AddChannelToIdeas < ActiveRecord::Migration[7.2]
  def up
    add_column :ideas, :channel, :string, null: false, default: 'online'

    safety_assured do
      execute <<~SQL.squish
        UPDATE ideas SET channel = CASE idea_import_files.import_type
          WHEN 'pdf' THEN 'paper'
          WHEN 'xlsx' THEN 'spreadsheet'
        END
        FROM idea_imports
        JOIN idea_import_files ON idea_import_files.id = idea_imports.file_id
        WHERE idea_imports.idea_id = ideas.id
          AND idea_import_files.import_type IN ('pdf', 'xlsx')
      SQL
    end
  end

  def down
    remove_column :ideas, :channel
  end
end
