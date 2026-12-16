# frozen_string_literal: true

# == Schema Information
#
# Table name: form_logic_conditions
#
#  id              :uuid             not null, primary key
#  position        :integer          not null
#  operator        :string           not null
#  source_field_id :uuid             not null
#  value           :jsonb
#  created_at      :datetime         not null
#  updated_at      :datetime         not null
#  jump_id         :uuid
#  field_rule_id   :uuid
#  source_statement_id :uuid
#
# Indexes
#
#  index_form_logic_conditions_on_field_rule_id_and_position  (field_rule_id,position) UNIQUE WHERE (field_rule_id IS NOT NULL)
#  index_form_logic_conditions_on_jump_id_and_position        (jump_id,position) UNIQUE WHERE (jump_id IS NOT NULL)
#  index_form_logic_conditions_on_source_field_id             (source_field_id)
#  index_form_logic_conditions_on_source_statement_id         (source_statement_id)
#
# Foreign Keys
#
#  fk_rails_...  (field_rule_id => form_logic_field_rules.id) ON DELETE => cascade
#  fk_rails_...  (jump_id => form_logic_jumps.id) ON DELETE => cascade
#  fk_rails_...  (source_field_id => custom_fields.id) ON DELETE => restrict
#  fk_rails_...  (source_statement_id => custom_field_matrix_statements.id) ON DELETE => restrict
#

# One condition of a jump or a field rule (exactly one of the two), on the answer to
# `source_field`, or for a matrix question on the answer to one of its statements,
# `source_statement`. A list of options goes in FormLogicConditionOption; `value` holds literals only.
class FormLogicCondition < ApplicationRecord
  belongs_to :jump, class_name: 'FormLogicJump', inverse_of: :conditions, optional: true
  belongs_to :field_rule, class_name: 'FormLogicFieldRule', inverse_of: :conditions, optional: true
  belongs_to :source_field, class_name: 'CustomField'
  belongs_to :source_statement, class_name: 'CustomFieldMatrixStatement', optional: true
  has_many :condition_options, class_name: 'FormLogicConditionOption', foreign_key: :condition_id,
    dependent: :delete_all, inverse_of: :condition
  has_many :options, through: :condition_options

  validates :operator, inclusion: { in: FormLogic::Conditions::OPERATORS }
  validates :position, presence: true
  validate :statement_of_source_field

  # The jump or field rule the condition belongs to.
  def rule
    jump || field_rule
  end

  private

  def statement_of_source_field
    return if source_statement.nil? || source_statement.custom_field_id == source_field_id

    errors.add(:source_statement, :invalid)
  end
end
