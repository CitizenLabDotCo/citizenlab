# frozen_string_literal: true

# == Schema Information
#
# Table name: custom_forms
#
#  id                         :uuid             not null, primary key
#  created_at                 :datetime         not null
#  updated_at                 :datetime         not null
#  participation_context_id   :uuid             not null
#  participation_context_type :string           not null
#  fields_last_updated_at     :datetime         not null
#  print_start_multiloc       :jsonb            not null
#  print_end_multiloc         :jsonb            not null
#  print_personal_data_fields :boolean          default(FALSE), not null
#
# Indexes
#
#  index_custom_forms_on_participation_context  (participation_context_id,participation_context_type) UNIQUE
#
class CustomForm < ApplicationRecord
  belongs_to :participation_context, polymorphic: true
  # Before custom_fields: the logic points to fields and options that are about to be deleted.
  has_many :form_logic_jumps, foreign_key: :form_id, dependent: :delete_all, inverse_of: :form
  has_many :form_logic_next_pages, foreign_key: :form_id, dependent: :delete_all, inverse_of: :form
  has_many :form_logic_field_rules, foreign_key: :form_id, dependent: :delete_all, inverse_of: :form
  has_many :custom_fields, -> { order(:ordering) }, as: :resource, dependent: :destroy, inverse_of: :resource
  has_many :text_images, as: :imageable, dependent: :destroy

  validates :participation_context, presence: true
  validates :participation_context_id, uniqueness: { scope: %i[participation_context_type] } # https://github.com/rails/rails/issues/34312#issuecomment-586870322

  delegate :project_id, to: :participation_context

  before_validation :sanitize_print_start_multiloc
  before_validation :sanitize_print_end_multiloc

  # Timestamp when the fields (not the form) were last updated.
  def fields_updated!
    update!(fields_last_updated_at: Time.now)
  end

  # The logic of the form's fields, keyed by field id (FormLogic::Store.read). Read once for
  # all fields loaded through `custom_fields`.
  def logic_by_field
    @logic_by_field ||= FormLogic::Store.read(self)
  end

  def forget_logic!
    @logic_by_field = nil
  end

  def reload(...)
    forget_logic!
    super
  end

  private

  def sanitize_print_start_multiloc
    return if print_start_multiloc.nil?

    self.print_start_multiloc = sanitize_multiloc(print_start_multiloc)
  end

  def sanitize_print_end_multiloc
    return if print_end_multiloc.nil?

    self.print_end_multiloc = sanitize_multiloc(print_end_multiloc)
  end

  def sanitize_multiloc(multiloc)
    service = SanitizationService.new

    multiloc = service.sanitize_multiloc(
      multiloc,
      %i[title alignment list decoration image]
    )

    service.remove_multiloc_empty_trailing_tags multiloc
  end
end
