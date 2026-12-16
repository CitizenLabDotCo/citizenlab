# frozen_string_literal: true

module FormLogic
  # Evaluates a rule's conditions against answers keyed by field id, with option ids for options.
  # Mirrored by front/app/utils/formLogic/walkSurvey.ts (`matches`); both are pinned by the shared
  # fixtures in back/spec/fixtures/form_logic/walker.
  #
  # A rule (a jump's `when`, `display`, `required_if`) holds a group: `{ "all": [condition, ...] }`
  # or `{ "any": [condition, ...] }`, where a condition is `{ field, statement?, op, value? }`.
  # A rule with a single condition is a group of one.
  #
  # Every operator returns false (never raises) for answers or values of the wrong type, so
  # Ruby and JavaScript cannot disagree on comparisons that one of them would coerce.
  #
  # Only `absent` matches a question without an answer (see `present?`); every other operator
  # needs one. So `none_of` means "answered, but not with any of these", not "anything but
  # these": an unanswered question doesn't match it. The builder words it that way ("is
  # answered, but not with"), and a jump's "any other answer" (`none_of`) and "no answer"
  # (`absent`) never both match. To include unanswered, combine with `absent` in an `any`.
  #
  #   present / absent      answered / not answered
  #   eq                    the answer is this value
  #   one_of                a single answer in the list
  #   none_of               an answer without any value of the list: a single answer not in it,
  #                         or a non-empty list answer (multi-select) of values, none of it
  #   contains_any          a list answer with at least one of the list
  #   contains_all          a list answer with every one of the list
  #   contains_other_than   a list answer with at least one value not in the list
  #   gt gte lt lte         a number answer compared with the value
  #
  # A condition on a matrix question names one of its statements (`statement`, its id) and checks
  # the answer to that statement, a scale value: answers to a matrix are keyed by statement id.
  module Conditions
    # The operators, and which input types and the form builder use them, are defined once in
    # operators.json. The frontend has a copy (front/app/utils/formLogic/operators.json, from
    # `npm run sync-logic-operators`), which its tests check against this one.
    DEFINITION = JSON.parse(File.read(File.join(__dir__, 'operators.json'))).freeze
    OPERATORS = DEFINITION['operators'].freeze
    VALUELESS_OPERATORS = DEFINITION['valueless'].freeze
    NUMERIC_OPERATORS = DEFINITION['comparisons'].freeze
    LIST_OPERATORS = DEFINITION['lists'].freeze
    EXCLUDING_OPERATORS = DEFINITION['excluding'].freeze
    BUILDER_OPERATORS = DEFINITION['builder'].freeze
    BUILDER_NUMBER_OPERATORS = DEFINITION['builder_number'].freeze
    OPERATORS_BY_INPUT_TYPE = DEFINITION['by_input_type'].each_with_object({}) do |group, by_type|
      group['input_types'].each { |input_type| by_type[input_type] = group['operators'].freeze }
    end.freeze
    # Input types whose answer is a number from 1 to the field's maximum.
    SCALE_TYPES = %w[linear_scale rating sentiment_linear_scale].freeze
    MATCHES = %w[all any].freeze
    CONDITION_KEYS = %w[field statement op value].freeze
    COMPARISONS = { 'gt' => :>, 'gte' => :>=, 'lt' => :<, 'lte' => :<= }.freeze

    module_function

    # Whether the value is a group: `all` or `any` with a list, and nothing else.
    def group?(value)
      value.is_a?(Hash) && value.size == 1 && MATCHES.include?(value.keys.first) && value.values.first.is_a?(Array)
    end

    def match_of(group)
      group.keys.first
    end

    def conditions_of(group)
      group.values.first
    end

    # Whether the value has the shape of a single condition (not a group, not a `not`).
    def condition?(value)
      value.is_a?(Hash) && value.key?('field') && (value.keys - CONDITION_KEYS).empty?
    end

    # The condition an excluding condition becomes when its list is empty.
    def any_answer(condition)
      condition.except('value').merge('op' => 'present')
    end

    # The operators a condition may use with a question of this input type as its source.
    def operators_for(input_type)
      OPERATORS_BY_INPUT_TYPE.fetch(input_type.to_s, DEFINITION['other_input_types'])
    end

    # The operators the builder offers on a question of this input type, in its order.
    def builder_operators(input_type)
      return BUILDER_NUMBER_OPERATORS + VALUELESS_OPERATORS if input_type.to_s == 'number'

      operators_for(input_type) & BUILDER_OPERATORS
    end

    # Whether the builder offers the operator on a question of this input type, given that the
    # type supports it (see operators_for).
    def builder_operator?(operator, input_type)
      BUILDER_OPERATORS.include?(operator) || number_comparison?(operator, input_type)
    end

    def valueless?(operator)
      VALUELESS_OPERATORS.include?(operator)
    end

    def number_comparison?(operator, input_type)
      input_type == 'number' && BUILDER_NUMBER_OPERATORS.include?(operator)
    end

    def match?(group, answers)
      raise InvalidProgram, "Not a group: #{group.inspect}" unless group?(group)

      conditions_of(group).public_send(match_of(group) == 'all' ? :all? : :any?) do |condition|
        operator_match?(condition['op'], answer_of(condition, answers), condition['value'])
      end
    end

    def answer_of(condition, answers)
      answer = answers[condition['field']]
      return answer unless condition.key?('statement')

      answer.is_a?(Hash) ? answer[condition['statement']] : nil
    end

    def present?(value)
      !(value.nil? || value == '' || value == [] || value == {})
    end

    def scalar?(value)
      value.is_a?(String) || number?(value) || value == true || value == false
    end

    def present_scalar?(value)
      scalar?(value) && present?(value)
    end

    def scalar_list?(value)
      value.is_a?(Array) && value.all? { |v| scalar?(v) }
    end

    def number?(value)
      value.is_a?(Integer) || value.is_a?(Float)
    end

    def operator_match?(operator, value, expected)
      case operator
      when 'present' then present?(value)
      when 'absent' then !present?(value)
      when 'eq' then scalar?(expected) && scalar?(value) && value == expected
      when 'one_of' then scalar_list?(expected) && present_scalar?(value) && expected.include?(value)
      when 'none_of' then none_of?(value, expected)
      when 'contains_any', 'contains_all', 'contains_other_than' then contains?(operator, value, expected)
      when *NUMERIC_OPERATORS then number?(value) && number?(expected) && value.public_send(COMPARISONS.fetch(operator), expected)
      else raise InvalidProgram, "Unknown operator #{operator.inspect}"
      end
    end

    def none_of?(value, expected)
      return false unless scalar_list?(expected)

      if value.is_a?(Array)
        present?(value) && scalar_list?(value) && value.none? { |v| expected.include?(v) }
      else
        present_scalar?(value) && expected.exclude?(value)
      end
    end

    def contains?(operator, value, expected)
      return false unless scalar_list?(expected) && value.is_a?(Array)
      return value.any? { |v| scalar?(v) && expected.include?(v) } if operator == 'contains_any'
      return value.any? { |v| scalar?(v) && expected.exclude?(v) } if operator == 'contains_other_than'

      expected.all? { |e| value.include?(e) }
    end
  end
end
