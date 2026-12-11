# frozen_string_literal: true

# A jump and a display or required_if rule have different columns, so they get their own
# tables. Rows keep their ids, so conditions only change which column points to them.
class SplitFormLogicRulesIntoJumpsAndFieldRules < ActiveRecord::Migration[7.2]
  def up
    create_table :form_logic_jumps, id: :uuid do |t|
      t.references :form, type: :uuid, null: false, index: true,
        foreign_key: { to_table: :custom_forms, on_delete: :cascade }
      t.references :page, type: :uuid, null: false, index: false,
        foreign_key: { to_table: :custom_fields, on_delete: :cascade }
      # The first jump of a page whose conditions match wins. A jump without conditions always
      # matches, so it is the page default.
      t.integer :position, null: false
      t.string :match, null: false, default: 'all'
      # Restrict: deleting a target page must decide what happens to its jumps.
      t.references :target_page, type: :uuid, null: true, index: true,
        foreign_key: { to_table: :custom_fields, on_delete: :restrict }
      t.boolean :target_end, null: false, default: false

      t.timestamps
    end
    add_index :form_logic_jumps, %i[page_id position], unique: true
    add_check_constraint :form_logic_jumps, "match IN ('all', 'any')", name: 'form_logic_jumps_match'
    add_check_constraint :form_logic_jumps, '(target_page_id IS NOT NULL) <> target_end', name: 'form_logic_jumps_target'

    create_table :form_logic_field_rules, id: :uuid do |t|
      t.references :form, type: :uuid, null: false, index: true,
        foreign_key: { to_table: :custom_forms, on_delete: :cascade }
      t.references :field, type: :uuid, null: false, index: false,
        foreign_key: { to_table: :custom_fields, on_delete: :cascade }
      t.string :action, null: false
      t.string :match, null: false, default: 'all'

      t.timestamps
    end
    # One rule per field and action: `match` combines its conditions, and nested groups are not
    # supported.
    add_index :form_logic_field_rules, %i[field_id action], unique: true
    add_check_constraint :form_logic_field_rules, "action IN ('display', 'required_if')", name: 'form_logic_field_rules_action'
    add_check_constraint :form_logic_field_rules, "match IN ('all', 'any')", name: 'form_logic_field_rules_match'

    # Saving never creates several rules for one field and action, so this should never fire.
    # Merging them would need nested groups, and dropping some would change the logic.
    duplicates = select_value(<<~SQL.squish)
      SELECT count(*) FROM (
        SELECT 1 FROM form_logic_rules WHERE field_id IS NOT NULL GROUP BY field_id, action HAVING count(*) > 1
      ) duplicates
    SQL
    raise "#{duplicates} fields have more than one form logic rule for the same action" if duplicates.to_i.positive?

    safety_assured do
      execute(<<~SQL.squish)
        INSERT INTO form_logic_jumps (id, form_id, page_id, position, match, target_page_id, target_end, created_at, updated_at)
        SELECT id, form_id, jump_from_page_id, position, match, target_page_id, target_end, created_at, updated_at
        FROM form_logic_rules WHERE action = 'jump'
      SQL
      execute(<<~SQL.squish)
        INSERT INTO form_logic_field_rules (id, form_id, field_id, action, match, created_at, updated_at)
        SELECT id, form_id, field_id, action, match, created_at, updated_at
        FROM form_logic_rules WHERE action <> 'jump'
      SQL

      add_reference :form_logic_conditions, :jump, type: :uuid, null: true, index: false,
        foreign_key: { to_table: :form_logic_jumps, on_delete: :cascade }
      add_reference :form_logic_conditions, :field_rule, type: :uuid, null: true, index: false,
        foreign_key: { to_table: :form_logic_field_rules, on_delete: :cascade }
      execute('UPDATE form_logic_conditions SET jump_id = rule_id WHERE rule_id IN (SELECT id FROM form_logic_jumps)')
      execute('UPDATE form_logic_conditions SET field_rule_id = rule_id WHERE rule_id IN (SELECT id FROM form_logic_field_rules)')
      remove_column :form_logic_conditions, :rule_id

      add_index :form_logic_conditions, %i[jump_id position], unique: true, where: 'jump_id IS NOT NULL'
      add_index :form_logic_conditions, %i[field_rule_id position], unique: true, where: 'field_rule_id IS NOT NULL'
      add_check_constraint :form_logic_conditions, '(jump_id IS NULL) <> (field_rule_id IS NULL)', name: 'form_logic_conditions_parent'

      drop_table :form_logic_rules
    end
  end

  def down
    create_table :form_logic_rules, id: :uuid do |t|
      t.references :form, type: :uuid, null: false, index: true,
        foreign_key: { to_table: :custom_forms, on_delete: :cascade }
      t.references :jump_from_page, type: :uuid, null: true, index: false,
        foreign_key: { to_table: :custom_fields, on_delete: :cascade }
      t.references :field, type: :uuid, null: true, index: false,
        foreign_key: { to_table: :custom_fields, on_delete: :cascade }
      t.string :action, null: false
      t.integer :position, null: false
      t.string :match, null: false, default: 'all'
      t.references :target_page, type: :uuid, null: true, index: true,
        foreign_key: { to_table: :custom_fields, on_delete: :restrict }
      t.boolean :target_end, null: false, default: false

      t.timestamps
    end
    add_index :form_logic_rules, %i[jump_from_page_id position], unique: true, where: 'jump_from_page_id IS NOT NULL'
    add_index :form_logic_rules, %i[field_id action position], unique: true, where: 'field_id IS NOT NULL'
    add_check_constraint :form_logic_rules, "action IN ('jump', 'display', 'required_if')", name: 'form_logic_rules_action'
    add_check_constraint :form_logic_rules, "match IN ('all', 'any')", name: 'form_logic_rules_match'
    add_check_constraint :form_logic_rules,
      "(action = 'jump' AND jump_from_page_id IS NOT NULL AND field_id IS NULL) OR " \
      "(action <> 'jump' AND field_id IS NOT NULL AND jump_from_page_id IS NULL)",
      name: 'form_logic_rules_owner'
    add_check_constraint :form_logic_rules,
      "(action = 'jump' AND (target_page_id IS NOT NULL) <> target_end) OR " \
      "(action <> 'jump' AND target_page_id IS NULL AND NOT target_end)",
      name: 'form_logic_rules_target'

    execute(<<~SQL.squish)
      INSERT INTO form_logic_rules (id, form_id, jump_from_page_id, action, position, match, target_page_id, target_end, created_at, updated_at)
      SELECT id, form_id, page_id, 'jump', position, match, target_page_id, target_end, created_at, updated_at
      FROM form_logic_jumps
    SQL
    execute(<<~SQL.squish)
      INSERT INTO form_logic_rules (id, form_id, field_id, action, position, match, created_at, updated_at)
      SELECT id, form_id, field_id, action, 0, match, created_at, updated_at
      FROM form_logic_field_rules
    SQL

    add_reference :form_logic_conditions, :rule, type: :uuid, null: true, index: true,
      foreign_key: { to_table: :form_logic_rules, on_delete: :cascade }
    execute('UPDATE form_logic_conditions SET rule_id = COALESCE(jump_id, field_rule_id)')
    change_column_null :form_logic_conditions, :rule_id, false
    remove_check_constraint :form_logic_conditions, name: 'form_logic_conditions_parent'
    remove_column :form_logic_conditions, :jump_id
    remove_column :form_logic_conditions, :field_rule_id
    add_index :form_logic_conditions, %i[rule_id position], unique: true

    drop_table :form_logic_jumps
    drop_table :form_logic_field_rules
  end
end
