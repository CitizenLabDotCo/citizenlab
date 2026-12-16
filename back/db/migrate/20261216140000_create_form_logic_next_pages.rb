# frozen_string_literal: true

# Where a page goes when none of its jumps match was a jump without conditions, after the page's
# other jumps. It gets its own table, so that a page has at most one. Jumps after it could never
# match, so they are dropped.
class CreateFormLogicNextPages < ActiveRecord::Migration[7.2]
  def up
    create_table :form_logic_next_pages, id: :uuid do |t|
      t.references :form, type: :uuid, null: false, index: true,
        foreign_key: { to_table: :custom_forms, on_delete: :cascade }
      t.references :page, type: :uuid, null: false, index: { unique: true },
        foreign_key: { to_table: :custom_fields, on_delete: :cascade }
      # Restrict: deleting a target page must decide what happens to the pages that go there.
      t.references :target_page, type: :uuid, null: true, index: true,
        foreign_key: { to_table: :custom_fields, on_delete: :restrict }
      t.boolean :target_end, null: false, default: false

      t.timestamps
    end
    add_check_constraint :form_logic_next_pages, '(target_page_id IS NOT NULL) <> target_end', name: 'form_logic_next_pages_target'

    safety_assured do
      execute(<<~SQL.squish)
        WITH unconditional_jumps AS (
          SELECT DISTINCT ON (page_id) id, form_id, page_id, position, target_page_id, target_end, created_at, updated_at
          FROM form_logic_jumps
          WHERE NOT EXISTS (SELECT 1 FROM form_logic_conditions WHERE jump_id = form_logic_jumps.id)
          ORDER BY page_id, position
        ), next_pages AS (
          INSERT INTO form_logic_next_pages (id, form_id, page_id, target_page_id, target_end, created_at, updated_at)
          SELECT id, form_id, page_id, target_page_id, target_end, created_at, updated_at FROM unconditional_jumps
        )
        DELETE FROM form_logic_jumps USING unconditional_jumps
        WHERE form_logic_jumps.page_id = unconditional_jumps.page_id AND form_logic_jumps.position >= unconditional_jumps.position
      SQL
    end
  end

  def down
    safety_assured do
      execute(<<~SQL.squish)
        INSERT INTO form_logic_jumps (id, form_id, page_id, position, match, target_page_id, target_end, created_at, updated_at)
        SELECT next_pages.id, next_pages.form_id, next_pages.page_id,
          COALESCE((SELECT max(position) + 1 FROM form_logic_jumps WHERE page_id = next_pages.page_id), 0),
          'all', next_pages.target_page_id, next_pages.target_end, next_pages.created_at, next_pages.updated_at
        FROM form_logic_next_pages next_pages
      SQL
    end
    drop_table :form_logic_next_pages
  end
end
