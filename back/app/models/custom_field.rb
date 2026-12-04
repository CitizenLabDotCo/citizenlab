# frozen_string_literal: true

# == Schema Information
#
# Table name: custom_fields
#
#  id                             :uuid             not null, primary key
#  resource_type                  :string
#  key                            :string
#  input_type                     :string
#  title_multiloc                 :jsonb
#  description_multiloc           :jsonb
#  required                       :boolean          default(FALSE)
#  ordering                       :integer
#  created_at                     :datetime         not null
#  updated_at                     :datetime         not null
#  enabled                        :boolean          default(TRUE), not null
#  code                           :string
#  resource_id                    :uuid
#  hidden                         :boolean          default(FALSE), not null
#  maximum                        :integer
#  logic                          :jsonb            not null
#  select_count_enabled           :boolean          default(FALSE), not null
#  maximum_select_count           :integer
#  minimum_select_count           :integer
#  random_option_ordering         :boolean          default(FALSE), not null
#  page_layout                    :string
#  linear_scale_label_1_multiloc  :jsonb            not null
#  linear_scale_label_2_multiloc  :jsonb            not null
#  linear_scale_label_3_multiloc  :jsonb            not null
#  linear_scale_label_4_multiloc  :jsonb            not null
#  linear_scale_label_5_multiloc  :jsonb            not null
#  linear_scale_label_6_multiloc  :jsonb            not null
#  linear_scale_label_7_multiloc  :jsonb            not null
#  dropdown_layout                :boolean          default(FALSE), not null
#  linear_scale_label_8_multiloc  :jsonb            not null
#  linear_scale_label_9_multiloc  :jsonb            not null
#  linear_scale_label_10_multiloc :jsonb            not null
#  linear_scale_label_11_multiloc :jsonb            not null
#  ask_follow_up                  :boolean          default(FALSE), not null
#  page_button_label_multiloc     :jsonb            not null
#  page_button_link               :string
#  question_category              :string
#  include_in_printed_form        :boolean          default(TRUE), not null
#  min_characters                 :integer
#  max_characters                 :integer
#  answers_visible_to             :string           default("moderators"), not null
#  show_as_filter                 :boolean          default(FALSE), not null
#
# Indexes
#
#  custom_fields_resource_id_ordering_unique             (resource_id,ordering) UNIQUE
#  index_custom_fields_on_ordering                       (ordering) UNIQUE WHERE (resource_id IS NULL)
#  index_custom_fields_on_resource_type_and_resource_id  (resource_type,resource_id)
#
class CustomField < ApplicationRecord
  include BulkReorderable
  include PlainTextMultiloc

  # The logic is in the form_logic_* rows (FormLogic::Store); `logic` is their v1 view. The
  # column holds the same, for a release that still reads it.
  self.ignored_columns += %w[logic]

  delegate :page?, :supports_submission?, :supports_average?, :supports_options?, :supports_other_option?, :supports_option_images?,
    :supports_follow_up?, :supports_text?, :supports_linear_scale?, :supports_linear_scale_labels?, :supports_matrix_statements?,
    :supports_single_selection?, :supports_multiple_selection?, :supports_selection?, :supports_select_count?, :supports_dropdown_layout?,
    :supports_free_text_value?, :supports_xlsx_export?, :supports_geojson?,
    :supports_printing?, :supports_pdf_import?, :supports_xlsx_import?,
    :supports_reference_distribution?, :supports_file_upload?, :supports_logic?, :supports_answer_facet?, to: :input_type_strategy

  acts_as_list column: :ordering, top_of_list: 0, scope: %i[resource_type resource_id], sequential_updates: true
  bulk_reorderable constraint_name: :custom_fields_resource_id_ordering_unique

  has_many_text_images from: :description_multiloc, as: :text_images
  accepts_nested_attributes_for :text_images

  has_many :options, -> { order(:ordering) }, dependent: :destroy, class_name: 'CustomFieldOption', inverse_of: :custom_field
  has_many :matrix_statements, -> { order(:ordering) }, dependent: :destroy, class_name: 'CustomFieldMatrixStatement', inverse_of: :custom_field

  belongs_to :resource, polymorphic: true, optional: true
  belongs_to :custom_form, foreign_key: :resource_id, optional: true, inverse_of: :custom_fields

  has_many :permissions_custom_fields, dependent: :destroy
  has_many :permissions, through: :permissions_custom_fields

  has_many :custom_field_bins, dependent: :destroy

  FIELDABLE_TYPES = %w[User CustomForm].freeze
  INPUT_TYPES = %w[
    checkbox date file_upload files html html_multiloc image_files linear_scale rating multiline_text multiline_text_multiloc
    multiselect multiselect_image number page point line polygon multipoint select select_image shapefile_upload text text_multiloc
    topic_ids cosponsor_ids ranking matrix_linear_scale sentiment_linear_scale
  ].freeze
  CODES = %w[
    author_id birthyear body_multiloc budget domicile gender idea_files_attributes idea_images_attributes
    location_description proposed_budget title_multiloc topic_ids cosponsor_ids
    title_page body_page uploads_page details_page
    page_quality_of_life page_service_delivery page_governance_and_trust
  ].freeze
  PAGE_LAYOUTS = %w[default map].freeze
  QUESTION_CATEGORIES = %w[quality_of_life service_delivery governance_and_trust other].freeze
  LINEAR_SCALE_MAX_RANGE = (2..11)

  validates :resource_type, presence: true, inclusion: { in: FIELDABLE_TYPES }
  validates(
    :key,
    presence: true,
    uniqueness: { scope: %i[resource_type resource_id] }, format: { with: /\A[a-zA-Z0-9_]+\z/, message: 'only letters, numbers and underscore' },
    if: :supports_submission?
  )
  validates :input_type, presence: true, inclusion: INPUT_TYPES
  validates :title_multiloc, presence: true, multiloc: { presence: true }, unless: :page?
  validates :description_multiloc, multiloc: { presence: false, html: true }
  validates :required, inclusion: { in: [true, false] }
  validates :enabled, inclusion: { in: [true, false] }
  validates :hidden, inclusion: { in: [true, false] }
  validates :select_count_enabled, inclusion: { in: [true, false] }
  validates :code, inclusion: { in: CODES }, uniqueness: { scope: %i[resource_type resource_id] }, allow_nil: true
  validates :maximum_select_count, comparison: { greater_than_or_equal_to: 0 }, if: :select_count_enabled_and_supported?, allow_nil: true
  validates :minimum_select_count, comparison: { greater_than_or_equal_to: 0 }, if: :select_count_enabled_and_supported?, allow_nil: true
  validates :maximum_select_count, absence: true, unless: :select_count_enabled_and_supported?
  validates :minimum_select_count, absence: true, unless: :select_count_enabled_and_supported?
  validates :page_layout, presence: true, inclusion: { in: PAGE_LAYOUTS }, if: :page?
  validates :page_layout, absence: true, unless: :page?
  validates :enabled, inclusion: { in: [true] }, if: :page?
  validates :question_category, absence: true, unless: :supports_category?
  validates :question_category, inclusion: { in: QUESTION_CATEGORIES }, allow_nil: true, if: :supports_category?
  validates :maximum, presence: true, inclusion: LINEAR_SCALE_MAX_RANGE, if: :supports_linear_scale?
  validates :min_characters, comparison: { greater_than_or_equal_to: 0 }, if: :supports_text?, allow_nil: true
  validates :max_characters, comparison: { greater_than: 0 }, if: :supports_text?, allow_nil: true
  validate :max_characters_greater_than_min_characters, if: :supports_text?
  validate :maximum_select_count_greater_than_or_equal_to_minimum, if: :select_count_enabled_and_supported?
  validate :validate_answers_visible_to
  validate :validate_show_as_filter

  enum :answers_visible_to, { public: 'public', moderators: 'moderators' }, prefix: true, validate: true

  before_validation :set_default_enabled
  # Declared ahead of `generate_key`, which builds the key from the first title value.
  plain_text_multiloc :title_multiloc,
    :page_button_label_multiloc,
    :linear_scale_label_1_multiloc,
    :linear_scale_label_2_multiloc,
    :linear_scale_label_3_multiloc,
    :linear_scale_label_4_multiloc,
    :linear_scale_label_5_multiloc,
    :linear_scale_label_6_multiloc,
    :linear_scale_label_7_multiloc,
    :linear_scale_label_8_multiloc,
    :linear_scale_label_9_multiloc,
    :linear_scale_label_10_multiloc,
    :linear_scale_label_11_multiloc
  before_validation :generate_key, on: :create
  before_validation :sanitize_description_multiloc
  before_validation :clear_logic_unless_supported
  after_save :write_assigned_logic
  before_destroy { FormLogic::Store.forget_field!(self) }
  after_create(if: :domicile?) { Area.recreate_custom_field_options }

  scope :registration, -> { where(resource_type: 'User') }
  scope :enabled, -> { where(enabled: true) }
  scope :disabled, -> { where(enabled: false) }
  scope :required, -> { where(required: true) }
  scope :not_hidden, -> { where(hidden: false) }
  scope :hidden, -> { where(hidden: true) }

  def policy_class
    case resource_type
    when 'User'
      UserCustomFields::UserCustomFieldPolicy
    when 'CustomForm'
      IdeaCustomFields::IdeaCustomFieldPolicy
    else
      raise "Polcy not implemented for resource type: #{resource_type}"
    end
  end

  # The field's logic in the v1 shape: `{ "rules" => [...] }` for a question,
  # `{ "next_page_id" => ... }` for a page.
  def logic
    @logic = logic_from_rows if @logic.nil?
    @logic
  end

  # Saving the field replaces the rows of its form with this logic and the other fields' logic.
  def logic=(value)
    value = value.to_unsafe_h if value.respond_to?(:to_unsafe_h)
    # String keys, as a jsonb column gives them.
    @logic = value.nil? ? {} : JSON.parse(value.to_json)
    @logic_assigned = true
  end

  def logic?
    logic.present? && logic != { 'rules' => [] }
  end

  # The logic as saved, before any assigned logic is saved.
  def logic_in_database
    logic_from_rows
  end

  def reload(...)
    @logic = nil
    @logic_assigned = false
    super
  end

  def input_type_strategy
    @input_type_strategy ||= "InputTypeStrategy::#{input_type.camelize}".constantize.new(self)
  end

  def includes_other_option?
    options.any?(&:other)
  end

  def ask_follow_up?
    ask_follow_up
  end

  def average_rankings(scope)
    # This basically starts from all combinations of answerable ID, option key
    # (value) and position (ordinality) and then calculates the average position
    # for each option. "#>> '{}'" is used to unescape the double quotes in the
    # JSONB value.
    return {} if input_type != 'ranking'

    CustomFieldAnswer.main_for(self)
      .where(answerable_id: scope)
      .joins('CROSS JOIN jsonb_array_elements(value) WITH ORDINALITY AS elem(value, ordinality)')
      .group("elem.value #>> '{}'")
      .average('elem.ordinality')
  end

  def rankings_counts(scope)
    # This basically starts from all combinations of answerable ID, option key
    # (value) and position (ordinality) and then calculates the count for each
    # option and position. "#>> '{}'" is used to unescape the double quotes in
    # the JSONB value.
    return {} if input_type != 'ranking'

    query_result = CustomFieldAnswer.main_for(self)
      .where(answerable_id: scope)
      .joins('CROSS JOIN jsonb_array_elements(value) WITH ORDINALITY AS elem(value, ordinality)')
      .group("elem.value #>> '{}'", 'elem.ordinality')
      .count

    # Transform pair to ordinality hash into a hash of hashes
    options.pluck(:key).index_with do |option_key|
      (1..options.size).index_with do |ranking|
        query_result[[option_key, ranking]] || 0
      end
    end
  end

  def built_in?
    !!code
  end

  def hidden?
    hidden
  end

  def enabled?
    enabled
  end

  def required?
    required
  end

  def domicile?
    s = UserFieldsInFormService
    (key == 'domicile' && code == 'domicile') || key == s.prefix_key('domicile')
  end

  def form_end_page?
    page? && key == 'form_end'
  end

  def select_count_enabled_and_supported?
    supports_select_count? && select_count_enabled
  end

  def custom_form_type?
    resource_type == 'CustomForm'
  end

  def can_show_as_filter?
    answers_visible_to_public? && supports_answer_facet?
  end

  # The value of a built-in input field is an attribute of the input, not an answer.
  def stored_on_model?
    built_in? && custom_form_type?
  end

  def user_type?
    resource_type == 'User'
  end

  # A user (registration) field embedded in an input form, identified by the
  # key prefix added in UserFieldsInFormService#add_user_fields_to_form.
  def user_field_in_form?
    key&.start_with?(UserFieldsInFormService.prefix) || false
  end

  def items_claz
    if custom_form_type?
      Idea
    elsif user_type?
      User
    else
      raise 'Unsupported resource type'
    end
  end

  def accept(visitor)
    visitor_method = :"visit_#{input_type}"
    raise "Unsupported input type: #{input_type}" if !visitor.respond_to? visitor_method

    visitor.send visitor_method, self
  end

  # Special behaviour for the title page
  def title_multiloc
    if code == 'title_page'
      key = "custom_forms.categories.main_content.#{input_term}.title"
      MultilocService.new.i18n_to_multiloc key
    else
      super
    end
  end

  def project_id
    resource.project_id if resource_type == 'CustomForm'
  end

  def other_option_text_field(print_version: false)
    return unless includes_other_option?

    other_field_key = "#{key}_other"
    other_option_title_multiloc = options.detect { |option| option[:other] == true }&.title_multiloc
    title_multiloc = MultilocService.new.i18n_to_multiloc(
      print_version ? 'custom_fields.ideas.other_input_field.print_title' : 'custom_fields.ideas.other_input_field.title',
      other_option: other_option_title_multiloc
    )

    CustomField.new(
      key: other_field_key,
      input_type: 'text',
      resource: resource,
      title_multiloc: title_multiloc,
      required: true,
      enabled: true,
      answers_visible_to: answers_visible_to
    )
  end

  def follow_up_text_field
    return unless ask_follow_up?

    follow_up_field_key = "#{key}_follow_up"
    title_multiloc = MultilocService.new.i18n_to_multiloc(
      'custom_fields.ideas.ask_follow_up_field.title'
    )

    CustomField.new(
      key: follow_up_field_key,
      input_type: 'multiline_text',
      title_multiloc: title_multiloc,
      required: false,
      enabled: true,
      answers_visible_to: answers_visible_to
    )
  end

  def additional_text_question_key
    other_option_text_field&.key || follow_up_text_field&.key
  end

  def additional_text_question?
    key&.end_with?('_other', '_follow_up')
  end

  def ordered_options
    @ordered_options ||= if random_option_ordering
      options.shuffle.sort_by { |o| o.other ? 1 : 0 }
    else
      options.order(:ordering)
    end
  end

  def ordered_transformed_options
    @ordered_transformed_options ||= domicile? ? domicile_options : ordered_options
  end

  def nth_linear_scale_multiloc(n)
    send(:"linear_scale_label_#{n}_multiloc")
  end

  def input_term
    phase = if resource.participation_context.instance_of?(Project)
      TimelineService.new.current_or_backup_transitive_phase(resource.participation_context)
    else
      resource.participation_context
    end
    phase&.input_term || Phase::FALLBACK_INPUT_TERM
  end

  def supports_category?
    participation_context = resource&.participation_context
    return false unless participation_context

    participation_context.pmethod.supports_custom_field_categories?
  end

  def question_category
    return 'other' if super.nil? && supports_category?

    super
  end

  def question_category_multiloc
    return nil unless supports_category?

    MultilocService.new.i18n_to_multiloc("custom_fields.community_monitor.question_categories.#{question_category}")
  end

  private

  def max_characters_greater_than_min_characters
    return unless min_characters.present? && max_characters.present?

    if max_characters <= min_characters
      errors.add(:max_characters, :max_must_be_greater_than_min_characters)
    end
  end

  def maximum_select_count_greater_than_or_equal_to_minimum
    return unless minimum_select_count.present? && maximum_select_count.present?

    if maximum_select_count < minimum_select_count
      errors.add(:maximum_select_count, :max_must_be_greater_than_or_equal_to_min_select_count)
    end
  end

  def set_default_enabled
    self.enabled = true if enabled.nil?
  end

  # Only the custom questions of an input form choose who sees their answers.
  def validate_answers_visible_to
    return if custom_form_type? && supports_submission? && !built_in?

    fixed_value = custom_form_type? && supports_submission? ? 'public' : 'moderators'
    errors.add(:answers_visible_to, :inclusion, value: answers_visible_to) if answers_visible_to != fixed_value
  end

  def validate_show_as_filter
    errors.add(:show_as_filter, :inclusion) if show_as_filter && !can_show_as_filter?
  end

  def generate_key
    return if key
    return if !supports_submission?

    title = title_multiloc.values.first
    return unless title

    self.key = CustomFieldService.new.generate_key(title) do |key_proposal|
      self.class.find_by(key: key_proposal, resource_type: resource_type)
    end
  end

  def sanitize_description_multiloc
    service = SanitizationService.new
    self.description_multiloc = service.sanitize_multiloc(
      description_multiloc,
      %i[title alignment list decoration link button image video]
    )
    self.description_multiloc = service.remove_multiloc_empty_trailing_tags description_multiloc
    self.description_multiloc = service.linkify_multiloc description_multiloc
  end

  # Return domicile options with IDs and descriptions taken from areas
  def domicile_options
    return options.order(:ordering) unless domicile?

    outside_title = MultilocService.new.i18n_to_multiloc('custom_field_options.domicile.outside')

    options.order(:ordering).includes(:area).map do |option|
      option.title_multiloc = option.area&.title_multiloc || outside_title
      option.key = option.answer_key
      option
    end
  end

  # Jumps only start from the types that support them; any field can have a display condition.
  def clear_logic_unless_supported
    @logic = @logic.slice('display') if @logic_assigned && !supports_logic?
  end

  def logic_from_rows
    return {} unless persisted? && resource_type == 'CustomForm' && resource

    resource.logic_by_field.fetch(id, {}).deep_dup
  end

  def write_assigned_logic
    return unless @logic_assigned

    @logic_assigned = false
    return unless resource_type == 'CustomForm' && resource&.persisted?
    return if previously_new_record? && @logic.blank?

    FormLogic::Store.write_field_v1!(self)
  end

  def initialize_dup(other)
    super
    @logic = other.logic.deep_dup
    @logic_assigned = false
  end
end

CustomField.include(SmartGroups::Extensions::CustomField)
CustomField.include(UserCustomFields::Patches::CustomField)
CustomField.include(Analysis::Patches::CustomField)
CustomField.include(CustomMaps::Extensions::CustomField)
