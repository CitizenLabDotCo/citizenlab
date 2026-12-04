# frozen_string_literal: true

# == Schema Information
#
# Table name: form_logic_rules
#
#  id             :uuid             not null, primary key
#  form_id        :uuid             not null
#  page_id        :uuid
#  field_id       :uuid
#  action         :string           not null
#  position       :integer          not null
#  match          :string           default("all"), not null
#  target_page_id :uuid
#  target_end     :boolean          default(FALSE), not null
#  created_at     :datetime         not null
#  updated_at     :datetime         not null
#
# Indexes
#
#  index_form_logic_rules_on_field_id_and_action_and_position  (field_id,action,position) UNIQUE WHERE (field_id IS NOT NULL)
#  index_form_logic_rules_on_form_id                           (form_id)
#  index_form_logic_rules_on_page_id_and_position              (page_id,position) UNIQUE WHERE (page_id IS NOT NULL)
#  index_form_logic_rules_on_target_page_id                    (target_page_id)
#
# Foreign Keys
#
#  fk_rails_...  (field_id => custom_fields.id) ON DELETE => cascade
#  fk_rails_...  (form_id => custom_forms.id) ON DELETE => cascade
#  fk_rails_...  (page_id => custom_fields.id) ON DELETE => cascade
#  fk_rails_...  (target_page_id => custom_fields.id) ON DELETE => restrict
#

# One rule of a form's logic. A jump belongs to the page it leaves from; display and
# required_if belong to the question they act on. Read and written by FormLogic::Store.
class FormLogicRule < ApplicationRecord
  ACTIONS = %w[jump display required_if].freeze
  MATCHES = %w[all any].freeze

  belongs_to :form, class_name: 'CustomForm'
  belongs_to :page, class_name: 'CustomField', optional: true
  belongs_to :field, class_name: 'CustomField', optional: true
  belongs_to :target_page, class_name: 'CustomField', optional: true
  has_many :conditions, -> { order(:position) }, class_name: 'FormLogicCondition', foreign_key: :rule_id,
    dependent: :delete_all, inverse_of: :rule

  validates :action, inclusion: { in: ACTIONS }
  validates :match, inclusion: { in: MATCHES }
  validates :position, presence: true
end
