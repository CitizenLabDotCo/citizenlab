# frozen_string_literal: true

class IdeaCustomFieldsService
  def initialize(custom_form)
    @custom_form = custom_form
    @participation_method = custom_form.participation_context.pmethod
  end

  def all_fields
    fields = if @custom_form.custom_field_ids.empty?
      @participation_method.default_fields(@custom_form)
    else
      @custom_form.custom_fields.includes(:map_config, :matrix_statements, options: [:image])
    end

    fields = fields.to_a

    form_end_field = fields.find(&:form_end_page?)
    if form_end_field
      fields.delete(form_end_field)
      fields << form_end_field
    end

    fields
  end

  # Fields included in tabular/report exports (xlsx + pdf): the form fields plus
  # the appended user/registration fields, minus non-exportable ones (pages,
  # image uploads).
  def exportable_fields
    UserFieldsInFormService
      .add_user_fields_to_form(all_fields, participation_method, custom_form)
      .filter(&:supports_xlsx_export?)
  end

  def geojson_supported_fields
    all_fields.filter(&:supports_geojson?)
  end

  def submittable_fields
    enabled_fields.select(&:supports_submission?)
  end

  def submittable_fields_with_other_options
    insert_other_option_text_fields(submittable_fields)
  end

  # Used in the printable PDF export
  def printable_fields
    enabled_fields_with_other_options(print_version: true).select(&:supports_printing?)
  end

  def xlsx_importable_fields
    enabled_fields_with_other_options.select(&:supports_xlsx_import?)
  end

  # The required questions on the idea's path through the form's logic that it leaves
  # unanswered. Built-in fields are left to the idea's own validations.
  def unanswered_required_fields_on_import(idea)
    fields = @import_fields ||= enabled_fields
    @import_guard ||= FormLogic::SubmissionGuard.new(fields)
    answer_values = idea.answer_values_by_key
    values = fields.reject(&:page?).each_with_object({}) do |field, result|
      value = answer_values[field.key]
      result[field.key] = value unless value.nil?
    end
    missing_keys = @import_guard.call(values, publishing: true).missing_required_keys
    fields.select { |f| missing_keys.include?(f.key) && !f.built_in? && f.supports_submission? }
  end

  def enabled_fields
    fields = all_fields.select(&:enabled?)
    UserFieldsInFormService.add_user_fields_to_form(fields, participation_method, custom_form)
  end

  def enabled_fields_with_other_options(print_version: false)
    insert_other_option_text_fields(enabled_fields, print_version:)
  end

  def survey_results_fields(structure_by_category: false)
    return enabled_fields unless structure_by_category && @participation_method.supports_custom_field_categories?

    # Restructure the results to order by category with each category as a page

    # Remove the original pages
    fields = enabled_fields.select(&:supports_submission?)

    # Order fields by the order of categories in custom field
    categories = CustomField::QUESTION_CATEGORIES
    sorted_fields = fields.sort_by do |field|
      [categories.index(field.question_category) || categories.size, field.ordering]
    end

    # Add a page per category
    categorised_fields = []
    current_category = nil
    sorted_fields.each do |field|
      if field.question_category != current_category
        categorised_fields << CustomField.new(
          id: SecureRandom.uuid,
          input_type: 'page',
          key: "category_#{field.question_category}",
          title_multiloc: field.question_category_multiloc
        )
      end
      current_category = field.question_category
      categorised_fields << field
    end
    categorised_fields
  end

  # The following params should not be editable after they have been created
  def remove_ignored_update_params(field_params)
    field_params.except(:code, :input_type)
  end

  def duplicate_all_fields
    fields = all_fields
    logic_id_map = {}
    copied_fields = fields.map do |field|
      # Duplicate fields to return with a new id
      copied_field = field.dup
      copied_field.id = SecureRandom.uuid
      copied_field.assign_attributes(CustomField::POINT_AS_MULTIPOINT_ATTRIBUTES) if copied_field.point?
      logic_id_map[field.id] = copied_field.id

      # Duplicate options with a new id, which the copied logic points to
      copied_options = field.options.map do |option|
        copied_option = option.dup
        copied_option.id = SecureRandom.uuid
        logic_id_map[option.id] = copied_option.id
        copied_option
      end
      copied_field.options = copied_options

      # Duplicate statements with a new id, which the copied logic points to
      copied_field.matrix_statements = field.matrix_statements.map do |statement|
        copied_statement = statement.dup
        copied_statement.id = SecureRandom.uuid
        logic_id_map[statement.id] = copied_statement.id
        copied_statement
      end

      # Duplicate and persist map config for custom_fields that can have an associated map_config
      if CustomField::MAP_CONFIG_INPUT_TYPES.include?(copied_field.input_type) && field.map_config
        original_map_config = CustomMaps::MapConfig.find(field.map_config.id)
        new_map_config = original_map_config.dup
        new_map_config.mappable = nil
        if new_map_config.save
          new_map_config_layers = original_map_config.layers.map(&:dup)
          new_map_config_layers.each do |layer|
            layer.map_config = new_map_config
            layer.save!
          end
          copied_field.map_config = new_map_config
        end
      end

      copied_field
    end

    # The logic points to the copies. Its targets are pages of the form or the end, as the rows
    # can't point anywhere else.
    copied_fields.each do |field|
      field.logic = FormLogic::ReferenceWalker.remap(field.logic, logic_id_map)
    end
  end

  private

  # @param fields [Enumerable<CustomField>]
  # @return [Array<CustomField>]
  def insert_other_option_text_fields(fields, print_version: false)
    all_fields = []
    fields.each do |field|
      all_fields << field
      all_fields << field.other_option_text_field(print_version:) if field.other_option_text_field(print_version:)
      all_fields << field.follow_up_text_field if field.follow_up_text_field && !print_version # NOTE: Currently not supported in print version
    end
    all_fields
  end

  attr_reader :custom_form, :participation_method
end
