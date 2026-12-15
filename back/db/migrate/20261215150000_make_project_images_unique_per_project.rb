# frozen_string_literal: true

# A project has one card image: creating a ProjectImage removes the project's other images
# (TAN-9255). This removes the duplicates still stored, then makes the index refuse new ones.
class MakeProjectImagesUniquePerProject < ActiveRecord::Migration[7.2]
  def up
    # Keeps the newest image of each project, the one it shows. single_use:keep_newest_project_image
    # has already removed the duplicates, so this deletes nothing where the task ran; elsewhere, a
    # duplicate left behind would make the index build fail and stop the deploy. Unlike the task,
    # it can't check that the file is in storage, and it leaves the deleted rows' files there.
    deleted = safety_assured do
      execute(<<~SQL.squish).cmd_tuples
        DELETE FROM project_images
        WHERE id IN (
          SELECT id FROM (
            SELECT id, ROW_NUMBER() OVER (PARTITION BY project_id ORDER BY created_at DESC, id DESC) AS n
            FROM project_images
            WHERE project_id IS NOT NULL
          ) numbered
          WHERE n > 1
        )
      SQL
    end
    say "Deleted #{deleted} duplicate project images in #{connection.current_schema}" if deleted.positive?

    remove_index :project_images, :project_id
    add_index :project_images, :project_id, unique: true
  end

  def down
    remove_index :project_images, :project_id
    add_index :project_images, :project_id
  end
end
