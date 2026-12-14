# frozen_string_literal: true

# == Schema Information
#
# Table name: form_logic_conditions
#
#  id              :uuid             not null, primary key
#  rule_id         :uuid             not null
#  position        :integer          not null
#  operator        :string           not null
#  source_field_id :uuid             not null
#  value           :jsonb
#  created_at      :datetime         not null
#  updated_at      :datetime         not null
#
# Indexes
#
#  index_form_logic_conditions_on_rule_id               (rule_id)
#  index_form_logic_conditions_on_rule_id_and_position  (rule_id,position) UNIQUE
#  index_form_logic_conditions_on_source_field_id       (source_field_id)
#
# Foreign Keys
#
#  fk_rails_...  (rule_id => form_logic_rules.id) ON DELETE => cascade
#  fk_rails_...  (source_field_id => custom_fields.id) ON DELETE => restrict
#

# One condition of a rule, on the answer to `source_field`. A list of options goes in
# FormLogicConditionOption; `value` holds literals only.
class FormLogicCondition < ApplicationRecord
  belongs_to :rule, class_name: 'FormLogicRule', inverse_of: :conditions
  belongs_to :source_field, class_name: 'CustomField'
  has_many :condition_options, class_name: 'FormLogicConditionOption', foreign_key: :condition_id,
    dependent: :delete_all, inverse_of: :condition
  has_many :options, through: :condition_options

  validates :operator, inclusion: { in: FormLogic::Conditions::OPERATORS }
  validates :position, presence: true
end
