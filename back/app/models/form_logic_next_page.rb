# frozen_string_literal: true

# == Schema Information
#
# Table name: form_logic_next_pages
#
#  id             :uuid             not null, primary key
#  form_id        :uuid             not null
#  page_id        :uuid             not null
#  target_page_id :uuid
#  target_end     :boolean          default(FALSE), not null
#  created_at     :datetime         not null
#  updated_at     :datetime         not null
#
# Indexes
#
#  index_form_logic_next_pages_on_form_id         (form_id)
#  index_form_logic_next_pages_on_page_id         (page_id) UNIQUE
#  index_form_logic_next_pages_on_target_page_id  (target_page_id)
#
# Foreign Keys
#
#  fk_rails_...  (form_id => custom_forms.id) ON DELETE => cascade
#  fk_rails_...  (page_id => custom_fields.id) ON DELETE => cascade
#  fk_rails_...  (target_page_id => custom_fields.id) ON DELETE => restrict
#

# Where a page goes when none of its jumps match: a later page, or the end. Read and written by
# FormLogic::Store.
class FormLogicNextPage < ApplicationRecord
  belongs_to :form, class_name: 'CustomForm'
  belongs_to :page, class_name: 'CustomField'
  belongs_to :target_page, class_name: 'CustomField', optional: true
end
