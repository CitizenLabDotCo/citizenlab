# frozen_string_literal: true

module FormLogic
  # Drops what the logic of a form can no longer apply to, before it is validated and saved:
  # answers its question no longer has (a deleted option, a scale value above the maximum), a
  # jump on "no answer" to a required question, conditions on a question or matrix statement that
  # is not in the form, and a jump on a question that is not on the jump's page. This is what
  # saving has always done with such leftovers, instead of refusing the form.
  # A display condition keeps "no answer" on a required question: a hidden or skipped required
  # question is unanswered.
  #
  # A dropped answer leaves its list, as with a deleted option (ReferenceWalker.drop_option);
  # a condition left without anything to match drops its rule.
  class Pruner
    LOGIC_KEYS = %w[jumps next display required_if].freeze

    # fields: in form order.
    def initialize(fields)
      fields = fields.map { |field| Field.wrap(field) }
      @questions = fields.select(&:question?).index_by(&:id)
      @page_ids = page_ids(fields)
    end

    # logic: { field id => the field's logic }
    def call(logic)
      logic.to_h do |owner_id, owner_logic|
        next [owner_id, owner_logic] unless owner_logic.is_a?(Hash)

        jumps = prune(owner_logic.slice('jumps', 'next'), jump_page_id: owner_id)
        conditions = prune(owner_logic.except('jumps', 'next'))
        [owner_id, owner_logic.except(*LOGIC_KEYS).merge(jumps, conditions)]
      end
    end

    private

    # jump_page_id: the page whose jumps these are, nil for display and required_if.
    def prune(logic, jump_page_id: nil)
      ReferenceWalker.rewrite(logic) do |group|
        ReferenceWalker.map_conditions(group) { |condition| prune_condition(condition, jump_page_id:) }
      end
    end

    def prune_condition(condition, jump_page_id:)
      source = @questions[condition['field']]
      return nil unless source
      # A deleted statement, or none: conditions on the whole matrix were possible before statements.
      return nil if source.matrix? && source.statement_ids.exclude?(condition['statement'])
      return nil if jump_page_id && @page_ids[source.id] != jump_page_id
      return nil if jump_page_id && condition['op'] == 'absent' && source.required
      return prune_scale_value(condition, source) if scale?(source) && !condition['value'].is_a?(Array)
      return condition unless condition['value'].is_a?(Array) && Conditions::LIST_OPERATORS.include?(condition['op'])

      known = scale?(source) ? condition['value'].select { |value| scale_value?(source, value) } : condition['value'] & source.option_ids
      return condition if known.size == condition['value'].size
      return nil if condition['op'] == 'contains_all'
      return condition.merge('value' => known) if known.any?

      Conditions::EXCLUDING_OPERATORS.include?(condition['op']) ? Conditions.any_answer(condition) : nil
    end

    # The page each question is on: the last page before it.
    def page_ids(fields)
      page_id = nil
      fields.each_with_object({}) do |field, result|
        page_id = field.id if field.page?
        result[field.id] = page_id if field.question?
      end
    end

    def prune_scale_value(condition, source)
      return condition if condition['value'].nil? || scale_value?(source, condition['value'])

      nil
    end

    # A matrix statement is answered with a scale value too.
    def scale?(source)
      source.options.empty? && (Conditions::SCALE_TYPES.include?(source.input_type) || source.matrix?)
    end

    def scale_value?(source, value)
      value.is_a?(Integer) && value >= 1 && (source.maximum.nil? || value <= source.maximum)
    end
  end
end
