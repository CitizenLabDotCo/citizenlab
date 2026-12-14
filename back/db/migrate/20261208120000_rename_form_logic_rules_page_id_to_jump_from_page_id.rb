# frozen_string_literal: true

# `page_id` only holds the page a jump leaves from; a page's display rule is owned through
# `field_id`. Postgres updates the owner constraint along with the column, and Rails renames the
# index.
class RenameFormLogicRulesPageIdToJumpFromPageId < ActiveRecord::Migration[7.2]
  def change
    # Until the new code runs, old processes fail to read or save survey logic. Accepted for the
    # few minutes of a deploy.
    safety_assured do
      rename_column :form_logic_rules, :page_id, :jump_from_page_id
    end
  end
end
