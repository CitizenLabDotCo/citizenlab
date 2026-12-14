# frozen_string_literal: true

module FormLogic
  # Drops what the logic of a form can no longer apply to, before it is validated and saved:
  # answers its question no longer has (a deleted option, a scale value above the maximum), a
  # jump on "no answer" to a required question, and conditions on a question that is not in the
  # form. This is what saving has always done with such leftovers, instead of refusing the form.
  # A display condition keeps "no answer" on a required question: a hidden or skipped required
  # question is unanswered.
  #
  # A dropped answer leaves its list, as with a deleted option (ReferenceWalker.drop_option);
  # a condition left without anything to match drops its rule.
  class Pruner
    LOGIC_KEYS = %w[jumps next display required_if].freeze

    def initialize(fields)
      @questions = fields.map { |field| Field.wrap(field) }.select(&:question?).index_by(&:id)
    end

    # logic: { field id => the field's logic }
    def call(logic)
      logic.transform_values do |owner_logic|
        next owner_logic unless owner_logic.is_a?(Hash)

        jumps = prune(owner_logic.slice('jumps', 'next'), in_jump: true)
        conditions = prune(owner_logic.except('jumps', 'next'), in_jump: false)
        owner_logic.except(*LOGIC_KEYS).merge(jumps, conditions)
      end
    end

    private

    def prune(logic, in_jump:)
      ReferenceWalker.rewrite(logic) do |condition|
        ReferenceWalker.map_leaves(condition) { |leaf| prune_leaf(leaf, in_jump:) }
      end
    end

    def prune_leaf(leaf, in_jump:)
      source = @questions[leaf['field']]
      return nil unless source
      return nil if in_jump && leaf['op'] == 'absent' && source.required
      return prune_scale_value(leaf, source) if scale?(source) && !leaf['value'].is_a?(Array)
      return leaf unless leaf['value'].is_a?(Array) && Conditions::LIST_OPERATORS.include?(leaf['op'])

      known = scale?(source) ? leaf['value'].select { |value| scale_value?(source, value) } : leaf['value'] & source.option_ids
      return leaf if known.size == leaf['value'].size
      return nil if leaf['op'] == 'contains_all'
      return leaf.merge('value' => known) if known.any?

      Conditions::EXCLUDING_OPERATORS.include?(leaf['op']) ? Conditions.any_answer(leaf) : nil
    end

    def prune_scale_value(leaf, source)
      return leaf if leaf['value'].nil? || scale_value?(source, leaf['value'])

      nil
    end

    def scale?(source)
      source.options.empty? && Conditions::SCALE_TYPES.include?(source.input_type)
    end

    def scale_value?(source, value)
      value.is_a?(Integer) && value >= 1 && (source.maximum.nil? || value <= source.maximum)
    end
  end
end
