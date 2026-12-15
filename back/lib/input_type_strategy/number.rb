# frozen_string_literal: true

module InputTypeStrategy
  class Number < Base
    def supports_average?
      true
    end

    def supports_reference_distribution?
      custom_field.code == 'birthyear'
    end

    def json_schema
      return { type: 'number' } if custom_field.code != 'birthyear'

      min_age = AppConfiguration.instance.settings('core', 'min_user_age') || 12
      { type: 'number', enum: (1900..(Time.now.year - min_age)).to_a.reverse }
    end

    def cast_xlsx_value(value)
      Utils.to_number(value)
    end

    def supports_logic?
      true
    end

    def logic_operators
      %w[eq gt gte lt lte present absent]
    end

    # Plain decimal notation only: Integer() and Float() would also accept Ruby
    # literals such as "1_963", "0x7AB" or "1e3".
    DECIMAL_FORMAT = /\A[-+]?\d+(\.\d+)?\z/

    # Number inputs in the browser yield strings ("1963"). Strings that aren't
    # numbers are kept as is, so answer validation still rejects them.
    def normalize_value(value)
      return value if !value.is_a?(String) || !DECIMAL_FORMAT.match?(value)

      # A zero decimal part ("1963.0") is stored as an integer: integer-only
      # answers such as birth years, and the ::integer casts below, expect one.
      value.match?(/\.0*[1-9]/) ? value.to_f : value.to_i
    end

    def answers_eq(answers, value)
      answers.where("(value #>> '{}')::float = ?", value)
    end

    def answers_one_of(answers, values)
      answers.where("(value #>> '{}')::integer IN (?)", values)
    end

    def answers_gt(answers, value)
      answers.where("(value #>> '{}')::float > ?", value)
    end

    def answers_gteq(answers, value)
      answers.where("(value #>> '{}')::float >= ?", value)
    end

    def answers_lt(answers, value)
      answers.where("(value #>> '{}')::float < ?", value)
    end

    def answers_lteq(answers, value)
      answers.where("(value #>> '{}')::float <= ?", value)
    end

    def answers_minimum(answers)
      answers.minimum("(value #>> '{}')::integer")
    end

    def answers_maximum(answers)
      answers.maximum("(value #>> '{}')::integer")
    end
  end
end
