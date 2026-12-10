# frozen_string_literal: true

# == Schema Information
#
# Table name: form_logic_rules
#
#  id             :uuid             not null, primary key
#  form_id        :uuid             not null
#  jump_from_page_id :uuid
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
#  index_form_logic_rules_on_jump_from_page_id_and_position    (jump_from_page_id,position) UNIQUE WHERE (jump_from_page_id IS NOT NULL)
#  index_form_logic_rules_on_target_page_id                    (target_page_id)
#
# Foreign Keys
#
#  fk_rails_...  (field_id => custom_fields.id) ON DELETE => cascade
#  fk_rails_...  (form_id => custom_forms.id) ON DELETE => cascade
#  fk_rails_...  (jump_from_page_id => custom_fields.id) ON DELETE => cascade
#  fk_rails_...  (target_page_id => custom_fields.id) ON DELETE => restrict
#

# One rule of a form's logic. Read and written by FormLogic::Store.
#
# Every rule has exactly one owner, in `jump_from_page_id` or in `field_id` (the other one is
# NULL). Both point at custom_fields, and pages are custom fields too, so the column says what
# the rule does, not what kind of field owns it:
#
#   jump_from_page_id = the page a jump leaves from. Only used by jumps.
#   field_id          = the field that is shown or made required. Used by everything else.
#
#   Rule                                        action       jump_from_page_id  field_id
#   "From page 2, if Q3 is Yes, go to page 5"   jump         page 2             NULL
#   Page 2's default next page                  jump         page 2             NULL
#   "Show Q4 only when Q3 is Yes"               display      NULL               Q4
#   "Show page 3 only when Q3 is Yes"           display      NULL               page 3
#   "Q4 is required when Q3 is Yes"             required_if  NULL               Q4
#
# So a page can own rules in both columns: its jumps under jump_from_page_id and its display rule
# under field_id. To find all rules of a page, query both. required_if is only for questions;
# pages never get one (enforced by FormLogic::Validator and Store, not by the database).
#
# Positions: a page's jumps are one ordered list per jump_from_page_id (first match wins, a jump
# without conditions is the default). display and required_if rules are numbered per field_id
# and action, and several rules of one action combine with OR.
class FormLogicRule < ApplicationRecord
  ACTIONS = %w[jump display required_if].freeze
  MATCHES = %w[all any].freeze

  belongs_to :form, class_name: 'CustomForm'
  belongs_to :jump_from_page, class_name: 'CustomField', optional: true
  belongs_to :field, class_name: 'CustomField', optional: true
  belongs_to :target_page, class_name: 'CustomField', optional: true
  has_many :conditions, -> { order(:position) }, class_name: 'FormLogicCondition', foreign_key: :rule_id,
    dependent: :delete_all, inverse_of: :rule

  validates :action, inclusion: { in: ACTIONS }
  validates :match, inclusion: { in: MATCHES }
  validates :position, presence: true
end
