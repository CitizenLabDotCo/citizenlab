# frozen_string_literal: true

module FormLogic
  # Every rewrite of ids inside one field's logic: copies, temporary ids from the form builder,
  # deleted options, questions and pages. References only live in fixed places (a condition's
  # `field` and `statement`, the option ids in a list `value`, a jump's `goto`, a page's `next`),
  # so one walker serves all of them. Never changes its input.
  #
  # A rule (a jump, `display` or `required_if`) that loses one of its conditions is dropped as a
  # whole, rather than reinterpreted: removing a condition from an `all` would make it broader, and
  # removing one from an `any` would change what it means. The exception is an
  # excluding list (`none_of`, `contains_other_than`): an answer for a deleted option counts as
  # any other answer, so the option just leaves the list, and an emptied list means any answer.
  module ReferenceWalker
    RULE_KEYS = %w[display required_if].freeze

    module_function

    def references(logic)
      refs = { fields: [], statements: [], options: [], pages: [] }
      each_condition(logic) { |condition| collect(condition, refs) }
      refs[:pages].concat(targets(logic))
      refs.transform_values(&:uniq)
    end

    def remap(logic, id_map)
      map = ->(id) { id_map.fetch(id, id) }
      rewrite(logic, page: ->(target) { target == END_TARGET ? target : map.call(target) }) do |group|
        map_conditions(group) do |condition|
          remapped = condition.merge('field' => map.call(condition['field']))
          remapped['statement'] = map.call(condition['statement']) if condition.key?('statement')
          remapped['value'] = condition['value'].map { |v| v.is_a?(String) ? map.call(v) : v } if list_value?(condition)
          remapped
        end
      end
    end

    def drop_option(logic, option_id)
      rewrite(logic) do |group|
        map_conditions(group) do |condition|
          next condition unless list_value?(condition) && condition['value'].include?(option_id)
          next nil if condition['op'] == 'contains_all'

          values = condition['value'] - [option_id]
          next condition.merge('value' => values) if values.any?

          Conditions::EXCLUDING_OPERATORS.include?(condition['op']) ? Conditions.any_answer(condition) : nil
        end
      end
    end

    # Only the rules on the given questions, for those who see only those questions.
    def keep_questions(logic, question_ids)
      rewrite(logic) do |group|
        map_conditions(group) { |condition| question_ids.include?(condition['field']) ? condition : nil }
      end
    end

    # A deleted question or page.
    def drop_field(logic, field_id)
      rewrite(logic, page: ->(target) { target == field_id ? nil : target }) do |group|
        map_conditions(group) { |condition| condition['field'] == field_id ? nil : condition }
      end
    end

    # Rewrites every rule's group with the block (nil drops the rule) and every target
    # with `page` (nil drops the jump or the page default).
    def rewrite(logic, page: ->(target) { target })
      result = {}
      jumps = Array(logic['jumps']).filter_map do |jump|
        condition = yield(jump['when'])
        target = page.call(jump['goto'])
        { 'when' => condition, 'goto' => target } if condition && target
      end
      result['jumps'] = jumps if jumps.any?
      result['next'] = page.call(logic['next']) if logic['next']
      result.delete('next') if result.key?('next') && result['next'].nil?
      RULE_KEYS.each do |key|
        condition = logic[key] && yield(logic[key])
        result[key] = condition if condition
      end
      result
    end

    # Rebuilds a group from its conditions; nil when any condition maps to nil. Anything else than a
    # group of conditions is returned as is, for FormLogic::Validator to refuse.
    def map_conditions(group)
      return nil unless group.is_a?(Hash)
      return group unless well_formed?(group)

      conditions = Conditions.conditions_of(group).map { |condition| yield condition.deep_dup }
      conditions.all? ? { Conditions.match_of(group) => conditions } : nil
    end

    def each_condition(logic, &block)
      Array(logic['jumps']).each { |jump| conditions_of(jump['when']).each(&block) }
      RULE_KEYS.each { |key| conditions_of(logic[key]).each(&block) }
    end

    def conditions_of(group)
      well_formed?(group) ? Conditions.conditions_of(group) : []
    end

    def well_formed?(group)
      Conditions.group?(group) && Conditions.conditions_of(group).all? { |condition| Conditions.condition?(condition) }
    end

    def collect(condition, refs)
      refs[:fields] << condition['field'] if condition['field']
      refs[:statements] << condition['statement'] if condition['statement']
      refs[:options].concat(condition['value'].grep(String)) if list_value?(condition)
    end

    def targets(logic)
      (Array(logic['jumps']).pluck('goto') + [logic['next']]).compact - [END_TARGET]
    end

    def list_value?(condition)
      Conditions::LIST_OPERATORS.include?(condition['op']) && condition['value'].is_a?(Array)
    end
  end
end
