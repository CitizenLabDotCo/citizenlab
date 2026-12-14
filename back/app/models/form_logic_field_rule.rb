# frozen_string_literal: true

# == Schema Information
#
# Table name: form_logic_field_rules
#
#  id         :uuid             not null, primary key
#  form_id    :uuid             not null
#  field_id   :uuid             not null
#  action     :string           not null
#  match      :string           default("all"), not null
#  created_at :datetime         not null
#  updated_at :datetime         not null
#
# Indexes
#
#  index_form_logic_field_rules_on_field_id_and_action  (field_id,action) UNIQUE
#  index_form_logic_field_rules_on_form_id              (form_id)
#
# Foreign Keys
#
#  fk_rails_...  (field_id => custom_fields.id) ON DELETE => cascade
#  fk_rails_...  (form_id => custom_forms.id) ON DELETE => cascade
#

# When a question or page is shown (`display`), or when a question is required (`required_if`).
# Read and written by FormLogic::Store. A field has at most one rule per action.
class FormLogicFieldRule < ApplicationRecord
  ACTIONS = %w[display required_if].freeze
  MATCHES = %w[all any].freeze

  belongs_to :form, class_name: 'CustomForm'
  belongs_to :field, class_name: 'CustomField'
  has_many :conditions, -> { order(:position) }, class_name: 'FormLogicCondition', foreign_key: :field_rule_id,
    dependent: :delete_all, inverse_of: :field_rule

  validates :action, inclusion: { in: ACTIONS }
  validates :match, inclusion: { in: MATCHES }
end
