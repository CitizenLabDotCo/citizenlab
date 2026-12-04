# frozen_string_literal: true

# Survey logic as rows, so that every page, question and option it refers to is a foreign key.
# See back/lib/form_logic/README.md.
class CreateFormLogicTables < ActiveRecord::Migration[7.2]
  def change
    create_table :form_logic_rules, id: :uuid do |t|
      t.references :form, type: :uuid, null: false, index: true,
        foreign_key: { to_table: :custom_forms, on_delete: :cascade }
      # The owner: a jump belongs to the page it leaves from, display and required_if to the
      # question they act on. A rule means nothing without its owner.
      t.references :page, type: :uuid, null: true, index: false,
        foreign_key: { to_table: :custom_fields, on_delete: :cascade }
      t.references :field, type: :uuid, null: true, index: false,
        foreign_key: { to_table: :custom_fields, on_delete: :cascade }
      t.string :action, null: false
      # Jumps of a page: the first one whose conditions match wins. A jump without
      # conditions always matches, so it is the page default.
      t.integer :position, null: false
      t.string :match, null: false, default: 'all'
      # Restrict: deleting a target page must decide what happens to its jumps.
      t.references :target_page, type: :uuid, null: true, index: true,
        foreign_key: { to_table: :custom_fields, on_delete: :restrict }
      t.boolean :target_end, null: false, default: false

      t.timestamps
    end

    add_index :form_logic_rules, %i[page_id position], unique: true, where: 'page_id IS NOT NULL'
    add_index :form_logic_rules, %i[field_id action position], unique: true, where: 'field_id IS NOT NULL'
    add_check_constraint :form_logic_rules, "action IN ('jump', 'display', 'required_if')", name: 'form_logic_rules_action'
    add_check_constraint :form_logic_rules, "match IN ('all', 'any')", name: 'form_logic_rules_match'
    add_check_constraint :form_logic_rules,
      "(action = 'jump' AND page_id IS NOT NULL AND field_id IS NULL) OR " \
      "(action <> 'jump' AND field_id IS NOT NULL AND page_id IS NULL)",
      name: 'form_logic_rules_owner'
    add_check_constraint :form_logic_rules,
      "(action = 'jump' AND (target_page_id IS NOT NULL) <> target_end) OR " \
      "(action <> 'jump' AND target_page_id IS NULL AND NOT target_end)",
      name: 'form_logic_rules_target'

    create_table :form_logic_conditions, id: :uuid do |t|
      t.references :rule, type: :uuid, null: false, index: true,
        foreign_key: { to_table: :form_logic_rules, on_delete: :cascade }
      t.integer :position, null: false
      t.string :operator, null: false
      # Restrict: dropping one condition of a rule would change what the rule means.
      t.references :source_field, type: :uuid, null: false, index: true,
        foreign_key: { to_table: :custom_fields, on_delete: :restrict }
      # Literals only (numbers, lists of numbers). Options go in form_logic_condition_options.
      t.jsonb :value

      t.timestamps
    end

    add_index :form_logic_conditions, %i[rule_id position], unique: true
    add_check_constraint :form_logic_conditions,
      "operator IN ('present', 'absent', 'eq', 'one_of', 'none_of', 'contains_any', 'contains_all', " \
      "'contains_other_than', 'gt', 'gte', 'lt', 'lte')",
      name: 'form_logic_conditions_operator'

    create_table :form_logic_condition_options, id: :uuid do |t|
      t.references :condition, type: :uuid, null: false, index: false,
        foreign_key: { to_table: :form_logic_conditions, on_delete: :cascade }
      t.references :option, type: :uuid, null: false, index: true,
        foreign_key: { to_table: :custom_field_options, on_delete: :restrict }

      t.timestamps
    end

    add_index :form_logic_condition_options, %i[condition_id option_id], unique: true
  end
end
