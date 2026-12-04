# frozen_string_literal: true

# == Schema Information
#
# Table name: form_logic_condition_options
#
#  id           :uuid             not null, primary key
#  condition_id :uuid             not null
#  option_id    :uuid             not null
#  created_at   :datetime         not null
#  updated_at   :datetime         not null
#
# Indexes
#
#  idx_on_condition_id_option_id_cebbae9bc8         (condition_id,option_id) UNIQUE
#  index_form_logic_condition_options_on_option_id  (option_id)
#
# Foreign Keys
#
#  fk_rails_...  (condition_id => form_logic_conditions.id) ON DELETE => cascade
#  fk_rails_...  (option_id => custom_field_options.id) ON DELETE => restrict
#

# An option in the list of a condition (`one_of`, `none_of`, `contains_*`).
class FormLogicConditionOption < ApplicationRecord
  belongs_to :condition, class_name: 'FormLogicCondition', inverse_of: :condition_options
  belongs_to :option, class_name: 'CustomFieldOption'
end
