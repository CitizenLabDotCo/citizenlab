# frozen_string_literal: true

# Saving never accepted a `required_if` rule, and the engine no longer evaluates one, so a field
# rule is only ever `display`.
class RemoveRequiredIfFormLogicRules < ActiveRecord::Migration[7.2]
  def up
    # The logic tables are small (only survey logic). Conditions cascade with their rule.
    safety_assured do
      execute "DELETE FROM form_logic_field_rules WHERE action = 'required_if'"
      remove_check_constraint :form_logic_field_rules, name: 'form_logic_field_rules_action'
      add_check_constraint :form_logic_field_rules, "action IN ('display')", name: 'form_logic_field_rules_action'
    end
  end

  def down
    safety_assured do
      remove_check_constraint :form_logic_field_rules, name: 'form_logic_field_rules_action'
      add_check_constraint :form_logic_field_rules, "action IN ('display', 'required_if')", name: 'form_logic_field_rules_action'
    end
  end
end
