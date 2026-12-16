# frozen_string_literal: true

module FormLogic
  # Evaluates one condition against answers keyed by field id, with option ids for options. Mirrored by
  # front/app/utils/formLogic/walkSurvey.ts (`matches`); both are pinned by the shared
  # fixtures in back/spec/fixtures/form_logic/walker.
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
    OPERATORS = %w[present absent eq one_of none_of contains_any contains_all contains_other_than gt gte lt lte].freeze
    NUMERIC_OPERATORS = %w[gt gte lt lte].freeze
    LIST_OPERATORS = %w[one_of none_of contains_any contains_all contains_other_than].freeze
    # "Any answer except these": with nothing left to except, any answer (`present`) matches,
    # still not an unanswered question.
    EXCLUDING_OPERATORS = %w[none_of contains_other_than].freeze
    # The operators the form builder offers, for jumps and display conditions alike (plus
    # BUILDER_NUMBER_OPERATORS on a number question, see builder_operator?), each on the input
    # types whose logic_operators include it. Saving accepts only these, and the printed form
    # describes them. The engine supports more; offering one means adding it here and to
    # BUILDER_OPERATORS in front/app/components/FormBuilder/displayConditions.ts (the shared
    # fixture spec/fixtures/form_logic/display/operators.json checks both).
    BUILDER_OPERATORS = %w[one_of none_of contains_any contains_all contains_other_than present absent].freeze
    # The comparisons the builder offers only for a number question. Scales support them too,
    # but the builder picks scale points there instead.
    # Mirrored by NUMBER_OPERATORS in front/app/components/FormBuilder/displayConditions.ts
    # (checked by the same fixture).
    BUILDER_NUMBER_OPERATORS = %w[eq gt gte lt lte].freeze
    # Input types whose answer is a number from 1 to the field's maximum.
    SCALE_TYPES = %w[linear_scale rating sentiment_linear_scale].freeze

    module_function

    # The condition an excluding leaf becomes when its list is empty.
    def any_answer(leaf)
      leaf.except('value').merge('op' => 'present')
    end

    # Whether the builder offers the operator on a question of this input type, given that the
    # type supports it (see InputTypeStrategy#logic_operators).
    def builder_operator?(operator, input_type)
      BUILDER_OPERATORS.include?(operator) || number_comparison?(operator, input_type)
    end

    def number_comparison?(operator, input_type)
      input_type == 'number' && BUILDER_NUMBER_OPERATORS.include?(operator)
    end

    def match?(condition, answers)
      return condition['all'].all? { |c| match?(c, answers) } if condition.key?('all')
      return condition['any'].any? { |c| match?(c, answers) } if condition.key?('any')
      return !match?(condition['not'], answers) if condition.key?('not')

      leaf?(condition['op'], answer_of(condition, answers), condition['value'])
    end

    def answer_of(leaf, answers)
      answer = answers[leaf['field']]
      return answer unless leaf.key?('statement')

      answer.is_a?(Hash) ? answer[leaf['statement']] : nil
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

    def leaf?(operator, value, expected)
      case operator
      when 'present' then present?(value)
      when 'absent' then !present?(value)
      when 'eq' then scalar?(expected) && scalar?(value) && value == expected
      when 'one_of' then scalar_list?(expected) && present_scalar?(value) && expected.include?(value)
      when 'none_of' then none_of?(value, expected)
      when 'contains_any', 'contains_all', 'contains_other_than' then contains?(operator, value, expected)
      when *NUMERIC_OPERATORS then number?(value) && number?(expected) && compare(operator, value, expected)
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

    def compare(operator, value, expected)
      case operator
      when 'gt' then value > expected
      when 'gte' then value >= expected
      when 'lt' then value < expected
      when 'lte' then value <= expected
      end
    end
  end
end
