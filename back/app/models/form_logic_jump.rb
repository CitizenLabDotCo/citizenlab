# frozen_string_literal: true

# == Schema Information
#
# Table name: form_logic_jumps
#
#  id             :uuid             not null, primary key
#  form_id        :uuid             not null
#  page_id        :uuid             not null
#  position       :integer          not null
#  match          :string           default("all"), not null
#  target_page_id :uuid
#  target_end     :boolean          default(FALSE), not null
#  created_at     :datetime         not null
#  updated_at     :datetime         not null
#
# Indexes
#
#  index_form_logic_jumps_on_form_id                (form_id)
#  index_form_logic_jumps_on_page_id_and_position   (page_id,position) UNIQUE
#  index_form_logic_jumps_on_target_page_id         (target_page_id)
#
# Foreign Keys
#
#  fk_rails_...  (form_id => custom_forms.id) ON DELETE => cascade
#  fk_rails_...  (page_id => custom_fields.id) ON DELETE => cascade
#  fk_rails_...  (target_page_id => custom_fields.id) ON DELETE => restrict
#

# A jump from a page to a later page, or to the end. Read and written by FormLogic::Store.
#
# A page's jumps are one list ordered by `position`: the first whose conditions match wins, and a
# jump without conditions always matches, so it is the page default.
class FormLogicJump < ApplicationRecord
  MATCHES = %w[all any].freeze

  belongs_to :form, class_name: 'CustomForm'
  belongs_to :page, class_name: 'CustomField'
  belongs_to :target_page, class_name: 'CustomField', optional: true
  has_many :conditions, -> { order(:position) }, class_name: 'FormLogicCondition', foreign_key: :jump_id,
    dependent: :delete_all, inverse_of: :jump

  validates :match, inclusion: { in: MATCHES }
  validates :position, presence: true
end
