# frozen_string_literal: true

module InputTypeStrategy
  class Base
    def initialize(custom_field)
      @custom_field = custom_field
    end

    def page?
      false
    end

    def supports_submission?
      !page?
    end

    def supports_average?
      false
    end

    def supports_options?
      false
    end

    def supports_other_option?
      false
    end

    def supports_option_images?
      false
    end

    def supports_follow_up?
      false
    end

    def supports_text?
      false
    end

    def supports_linear_scale?
      false
    end

    def supports_linear_scale_labels?
      supports_linear_scale?
    end

    def supports_matrix_statements?
      false
    end

    def supports_single_selection?
      false
    end

    def supports_multiple_selection?
      false
    end

    # Whether the answers can be counted per option, as a filter facet.
    def supports_answer_facet?
      false
    end

    def supports_selection?
      supports_single_selection? || supports_multiple_selection?
    end

    def supports_select_count?
      false
    end

    def supports_dropdown_layout?
      false
    end

    def supports_free_text_value?
      supports_text? || (supports_options? && custom_field.includes_other_option?) || supports_follow_up?
    end

    def supports_xlsx_export?
      true
    end

    def supports_geojson?
      true
    end

    def supports_printing?
      custom_field.enabled? && custom_field.include_in_printed_form
    end

    def supports_pdf_import?
      supports_printing?
    end

    def supports_xlsx_import?
      true
    end

    # Whether this field supports comparison against a reference population distribution
    # for representativeness analysis. Only fields with discrete/categorical values qualify.
    def supports_reference_distribution?
      false
    end

    def supports_file_upload?
      false
    end

    def supports_logic?
      false
    end

    # Operators a logic condition may use with this field as its source. Becomes the single
    # registry behind supports_logic? (FE and BE), the Validator and the builder's pickers.
    # Whether a question was answered works for every question.
    def logic_operators
      supports_submission? ? %w[present absent] : []
    end

    # The JSON schema for a single value, permissive by default.
    def json_schema
      {}
    end

    def cast_xlsx_value(value)
      String(value)
    end

    def normalize_value(value)
      value
    end

    def answers_present(answers)
      answers
    end

    %w[eq one_of matching gt gteq lt lteq before after on].each do |condition|
      define_method(:"answers_#{condition}") do |_answers, _value|
        raise NotImplementedError, "#{self.class.name} does not support the #{condition} answers condition"
      end
    end

    protected

    attr_reader :custom_field

    # Logic on multiselect questions is no longer offered, but questions created
    # before that keep the jumps they already had.
    LEGACY_MULTISELECT_LOGIC_CUTOFF = Time.utc(2026, 1, 18)

    def legacy_multiselect_logic?
      custom_field.created_at.present? &&
        custom_field.created_at < LEGACY_MULTISELECT_LOGIC_CUTOFF &&
        custom_field.persisted? &&
        FormLogicCondition.joins(:rule).exists?(source_field_id: custom_field.id, form_logic_rules: { action: 'jump' })
    end
  end
end
