# frozen_string_literal: true

module FormLogic
  # The attributes of a custom field the engine needs, so the engine runs the same on
  # records, on in-memory fields (such as the injected user fields page) and on fixtures.
  Field = Struct.new(:id, :key, :input_type, :required, :enabled, :maximum, :options, :statements, :logic, :form_id, keyword_init: true) do
    def self.from_custom_field(custom_field, logic: custom_field.logic)
      new(
        id: custom_field.id,
        key: custom_field.key,
        input_type: custom_field.input_type,
        required: custom_field.required? == true,
        enabled: custom_field.enabled? != false,
        maximum: custom_field.maximum,
        options: custom_field.options.map { |option| Option.new(id: option.id, key: option.answer_key) },
        statements: statements_of(custom_field),
        logic: logic || {},
        form_id: custom_field.resource_type == 'CustomForm' ? custom_field.resource_id : nil
      )
    end

    def self.from_h(attributes)
      new(
        id: attributes.fetch('id'),
        key: attributes['key'],
        input_type: attributes.fetch('input_type'),
        required: attributes['required'] == true,
        enabled: attributes['enabled'] != false,
        maximum: attributes['maximum'],
        options: (attributes['options'] || []).map { |option| Option.new(id: option.fetch('id'), key: option.fetch('key')) },
        statements: (attributes['matrix_statements'] || []).map { |statement| Statement.new(id: statement.fetch('id'), key: statement.fetch('key')) },
        logic: attributes['logic'] || {},
        form_id: attributes['form_id']
      )
    end

    # Only a matrix has statements; other fields don't query them.
    def self.statements_of(custom_field)
      return [] unless custom_field.input_type == 'matrix_linear_scale'

      custom_field.matrix_statements.map { |statement| Statement.new(id: statement.id, key: statement.key) }
    end

    def self.wrap(field)
      field.is_a?(Field) ? field : from_custom_field(field)
    end

    def page?
      input_type == 'page'
    end

    def question?
      !page?
    end

    def form_end?
      page? && key == 'form_end'
    end

    def user_page?
      page? && key == 'user_page'
    end

    def option_ids
      options.map(&:id)
    end

    # Fields built in memory (such as the user fields page) may leave out the statements.
    def statements
      self[:statements] || []
    end

    def matrix?
      input_type == 'matrix_linear_scale'
    end

    def statement_ids
      statements.map(&:id)
    end

    def logic_operators
      strategy = "InputTypeStrategy::#{input_type.to_s.camelize}".safe_constantize
      strategy && strategy < InputTypeStrategy::Base ? strategy.new(nil).logic_operators : []
    end
  end

  Option = Struct.new(:id, :key, keyword_init: true)
  Statement = Struct.new(:id, :key, keyword_init: true)
end
