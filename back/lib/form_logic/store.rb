# frozen_string_literal: true

module FormLogic
  # The engine's logic as rows (FormLogicRule, FormLogicCondition, FormLogicConditionOption), so
  # that every page, question and option it refers to is a foreign key.
  #
  # Rows are flat: a rule has a list of conditions combined with `match` (all or any). Several
  # display or required_if rules on one question combine with OR; a page's display rules belong to
  # the page through `field_id`, like a question's. A page's jumps are ordered by
  # `position` and the first one that matches wins; a jump without conditions is the page default.
  #
  # The rows are the source. The form builder, the API and `CustomField#logic` still use the v1
  # shape: `v1` reads the rows in it and `write_v1!` writes it. `custom_fields.logic` is kept as
  # the v1 of the rows (`write!` writes it), but nothing reads it except `sync_from_stored!` and
  # StoreCheck.
  module Store
    class UnsupportedLogic < StandardError; end

    module_function

    # Rebuilds the form's rows from the logic in `custom_fields.logic`. Returns the normalizer's
    # report of what it dropped or found wrong.
    def sync_from_stored!(form)
      write_v1!(form, stored_fields(form))
    end

    # Replaces the form's rows with the v1 logic of `fields`, the form's fields in order.
    # Returns the normalizer's report of what it dropped or found wrong.
    def write_v1!(form, fields)
      fields = fields.map { |field| Field.wrap(field) }
      # Disabled questions keep their rules, so they still work once enabled again. The compiler
      # leaves them out.
      result = LegacyNormalizer.new(fields.map { |field| field.dup.tap { |f| f.enabled = true } }).call
      write!(form, fields, result.logic)
      result.report
    end

    # Replaces the form's rows with the field's v1 logic, and the logic of the other fields as
    # the rows have it.
    def write_field_v1!(field)
      form = field.resource
      current = v1(form)
      fields = CustomField.where(resource: form).includes(:options).order(:ordering).map do |record|
        Field.from_custom_field(record, logic: record.id == field.id ? field.logic : current.fetch(record.id, {}))
      end
      write_v1!(form, fields)
    end

    # Replaces the form's rows with `logic`: engine logic keyed by the id of the page or question
    # it belongs to, as LegacyNormalizer returns it.
    def write!(form, fields, logic)
      FormLogicRule.transaction do
        Writer.new(form, fields).call(logic)
        write_stored!(form)
      end
    end

    # The rows in the v1 shape, keyed by field id: `{ "rules" => [...] }` for a question,
    # `{ "next_page_id" => ... }` for a page, and `{ "display" => Cond }` in the engine's format
    # for either. A jump with several conditions can't be told in v1, so it is left out;
    # required_if rules too.
    def v1(form)
      V1.new(form_id(form)).call
    end

    # Writes the rows in the v1 shape to `custom_fields.logic`, so a release that reads it still
    # runs the same logic. Without display conditions: such a release can't run them, and its
    # builder would refuse to save a field that has one.
    def write_stored!(form)
      CustomField.where(resource_type: 'CustomForm', resource_id: form_id(form)).update_all(
        ["logic = COALESCE(CAST(? AS jsonb) -> CAST(id AS text), '{}'::jsonb)", V1.new(form_id(form)).call(display: false).to_json]
      )
      form.forget_logic! if form.is_a?(CustomForm)
    end

    # The form's rows as engine logic, keyed like the input of `write!`. Takes the form or its id.
    def read(form)
      rules = FormLogicRule.where(form_id: form_id(form)).order(:position)
        .includes(conditions: { condition_options: :option }).to_a
      logic = {}
      rules.select(&:page_id).group_by(&:page_id).each { |page_id, jumps| logic[page_id] = read_page(jumps) }
      # A page's display rules are owned by the page as a field, next to its jumps.
      rules.select(&:field_id).group_by(&:field_id).each { |field_id, rules_of_field| (logic[field_id] ||= {}).merge!(read_question(rules_of_field)) }
      logic
    end

    # Before a question or page is deleted: from now on its answer is always missing. A condition
    # on it that needs an answer leaves an `any` rule; any other rule that uses it is dropped as a
    # whole, rather than reinterpreted. A jump to it ends the survey, as it did before.
    def forget_field!(field)
      FormLogicCondition.where(source_field_id: field.id).includes(:rule).group_by(&:rule).each do |rule, conditions|
        forget_conditions!(rule, conditions, always_match: conditions.any? { |condition| condition.operator == 'absent' })
      end
      FormLogicRule.where(target_page_id: field.id).update_all(target_page_id: nil, target_end: true)
    end

    # Before an option is deleted, with the semantics of ReferenceWalker.drop_option: the option
    # leaves the list, and an excluding list that is left empty matches any answer. A
    # `contains_all` condition, or one whose list is left empty, can no longer match: it leaves an
    # `any` rule, and drops any other rule.
    def forget_option!(option)
      links = FormLogicConditionOption.where(option_id: option.id).includes(condition: %i[condition_options rule])
      dead = links.select do |link|
        condition = link.condition
        remaining = condition.condition_options.count { |other| other.option_id != option.id }
        next true if condition.operator == 'contains_all' || (remaining.zero? && Conditions::EXCLUDING_OPERATORS.exclude?(condition.operator))

        link.delete
        condition.update!(operator: 'present', value: nil) if remaining.zero?
        false
      end
      dead.map(&:condition).group_by(&:rule).each { |rule, conditions| forget_conditions!(rule, conditions, always_match: false) }
    end

    # Conditions that can never match again are no-ops in an `any` rule that has other conditions.
    def forget_conditions!(rule, conditions, always_match:)
      others = rule.conditions.where.not(id: conditions.map(&:id))
      if !always_match && rule.match == 'any' && others.exists?
        FormLogicCondition.where(id: conditions.map(&:id)).delete_all
      else
        FormLogicRule.where(id: rule.id).delete_all
      end
    end

    # The form's fields with the logic in `custom_fields.logic`.
    def stored_fields(form)
      records = CustomField.where(resource: form).includes(:options).order(:ordering).to_a
      stored = CustomField.where(id: records.map(&:id)).pluck(:id, Arel.sql('logic')).to_h
      records.map { |record| Field.from_custom_field(record, logic: stored[record.id] || {}) }
    end

    def form_id(form)
      form.is_a?(CustomForm) ? form.id : form
    end

    def read_page(jumps)
      result = {}
      jumps.sort_by(&:position).each do |jump|
        target = jump.target_end ? END_TARGET : jump.target_page_id
        if jump.conditions.empty?
          # Jumps after one without conditions can never match.
          result['next'] = target
          break
        end
        (result['jumps'] ||= []) << { 'when' => read_condition(jump), 'goto' => target }
      end
      result
    end

    def read_question(rules)
      rules.group_by(&:action).transform_values do |rules_of_action|
        conditions = rules_of_action.sort_by(&:position).map { |rule| read_condition(rule) }
        conditions.one? ? conditions.first : { 'any' => conditions }
      end
    end

    def read_condition(rule)
      leaves = rule.conditions.sort_by(&:position).map { |condition| read_leaf(condition) }
      leaves.one? ? leaves.first : { rule.match => leaves }
    end

    def read_leaf(condition)
      leaf = { 'field' => condition.source_field_id, 'op' => condition.operator }
      if condition.condition_options.any?
        leaf['value'] = condition.condition_options.map(&:option).sort_by(&:ordering).map(&:id)
      elsif !condition.value.nil?
        leaf['value'] = condition.value
      end
      leaf
    end

    class V1
      def initialize(form_id)
        @form_id = form_id
      end

      def call(display: true)
        rules = FormLogicRule.where(form_id: @form_id, action: display ? %w[jump display] : 'jump').order(:position)
          .includes(conditions: { condition_options: :option }).to_a
        jumps = rules.select { |rule| rule.action == 'jump' }
        result = {}
        by_question = Hash.new { |hash, key| hash[key] = [] }
        jumps.group_by(&:page_id).each do |page_id, page_jumps|
          page_jumps.sort_by(&:position).each do |jump|
            if jump.conditions.empty?
              result[page_id] = { 'next_page_id' => goto(jump) }
              # Jumps after one without conditions can never match.
              break
            end
            by_question[jump.conditions.first.source_field_id] << [jump.conditions.first, goto(jump)] if jump.conditions.one?
          end
        end
        by_question.each do |question_id, conditions|
          question_rules = question_rules(conditions)
          result[question_id] = { 'rules' => question_rules } if question_rules.any?
        end
        rules.select { |rule| rule.action == 'display' }.group_by(&:field_id).each do |field_id, display_rules|
          (result[field_id] ||= {}).merge!(Store.read_question(display_rules))
        end
        result
      end

      private

      # In the order the builder shows them: by option or value, then any other answer, then no
      # answer. The order doesn't change the path: v1 runs the farthest matching target.
      def question_rules(conditions)
        explicit = conditions.flat_map { |condition, _| explicit_values(condition) }.to_set
        rules = conditions.flat_map do |condition, goto|
          values = case condition.operator
          when 'one_of', 'contains_any', 'eq' then explicit_values(condition)
          when 'absent' then ['no_answer']
          # "Any other answer" is stored as the answers that have a rule of their own.
          when 'none_of', 'contains_other_than' then list(condition).to_set == explicit ? ['any_other_answer'] : []
          when 'present' then explicit.empty? ? ['any_other_answer'] : []
          else []
          end
          values.map { |value| [sort_key(condition, value), { 'if' => value, 'goto_page_id' => goto }] }
        end
        rules.each_with_index.sort_by { |(key, _rule), index| [*key, index] }.map { |(_key, rule), _index| rule }
      end

      def sort_key(condition, value)
        case value
        when 'any_other_answer' then [1, 0]
        when 'no_answer' then [2, 0]
        when Numeric then [0, value]
        else [0, condition.condition_options.find { |link| link.option_id == value }&.option&.ordering || 0]
        end
      end

      def explicit_values(condition)
        %w[one_of contains_any eq].include?(condition.operator) ? list(condition) : []
      end

      def list(condition)
        condition.condition_options.any? ? condition.condition_options.map(&:option_id) : Array(condition.value)
      end

      def goto(jump)
        jump.target_end ? end_page_id : jump.target_page_id
      end

      def end_page_id
        @end_page_id ||= CustomField.where(resource_type: 'CustomForm', resource_id: @form_id, input_type: 'page', key: 'form_end').pick(:id) ||
                         LegacyNormalizer::OLD_END_TARGET
      end
    end

    class Writer
      def initialize(form, fields)
        @form = form
        @fields = fields.map { |field| Field.wrap(field) }
        @fields_by_id = @fields.index_by(&:id)
        @pages = @fields.select(&:page?)
        @page_index = @pages.each_with_index.to_h { |page, index| [page.id, index] }
      end

      def call(logic)
        FormLogicRule.where(form_id: @form.id).delete_all
        logic.each do |owner_id, owner_logic|
          owner = @fields_by_id[owner_id]
          next unless owner

          write_page(owner, owner_logic) if owner.page?
          write_display_rules(owner, owner_logic)
        end
      end

      private

      def write_page(page, logic)
        jumps = Array(logic['jumps']).map { |jump| [jump['when'], jump['goto']] }
        jumps << [nil, logic['next']] if logic.key?('next')
        position = 0
        jumps.each do |condition, goto|
          conditions = condition && flatten(condition)
          next if condition && !conditions

          rule = FormLogicRule.create!(
            form_id: @form.id, page_id: page.id, action: 'jump', position: position,
            match: conditions&.first || 'all', **target(page, goto)
          )
          write_conditions(rule, conditions&.last || [])
          position += 1
        end
      end

      # Display rules of a page or question, and required_if rules of a question.
      def write_display_rules(owner, logic)
        actions = owner.page? ? %w[display] : %w[display required_if]
        actions.each do |action|
          next unless logic[action]

          # Rules of one action combine with OR, so an `any` of groups is one rule per group.
          groups = logic[action].is_a?(Hash) && logic[action].key?('any') && logic[action]['any'].any? { |part| group?(part) } ? logic[action]['any'] : [logic[action]]
          groups.each_with_index do |group, position|
            conditions = flatten(group)
            next unless conditions

            rule = FormLogicRule.create!(form_id: @form.id, field_id: owner.id, action: action, position: position, match: conditions.first)
            write_conditions(rule, conditions.last)
          end
        end
      end

      # [match, leaves] for a leaf or a group of leaves; nil when a leaf can't be stored (its
      # question or all its options are not in the form), which drops the rule, as the compiler
      # does.
      def flatten(condition)
        match, leaves = if group?(condition)
          key = condition.key?('all') ? 'all' : 'any'
          [key, condition[key]]
        else
          ['all', [condition]]
        end
        raise UnsupportedLogic, "can't store #{condition.inspect}" if leaves.empty? || leaves.any? { |leaf| !leaf?(leaf) }

        stored = leaves.map { |leaf| storable_leaf(leaf) }
        stored.all? ? [match, stored] : nil
      end

      def group?(condition)
        condition.is_a?(Hash) && (condition.key?('all') || condition.key?('any'))
      end

      def leaf?(condition)
        condition.is_a?(Hash) && condition.key?('field') && condition.key?('op')
      end

      def storable_leaf(leaf)
        source = @fields_by_id[leaf['field']]
        return nil unless source&.question?
        return leaf unless leaf['value'].is_a?(Array) && source.options.any?

        option_ids = leaf['value'] & source.option_ids
        return leaf.merge('value' => option_ids) if option_ids.any?

        Conditions::EXCLUDING_OPERATORS.include?(leaf['op']) ? Conditions.any_answer(leaf) : nil
      end

      def write_conditions(rule, leaves)
        leaves.each_with_index do |leaf, position|
          source = @fields_by_id[leaf['field']]
          option_values = leaf['value'].is_a?(Array) && source.options.any?
          condition = FormLogicCondition.create!(
            rule: rule, position: position, operator: leaf['op'], source_field_id: source.id,
            value: option_values ? nil : leaf['value']
          )
          next unless option_values

          leaf['value'].each { |option_id| FormLogicConditionOption.create!(condition: condition, option_id: option_id) }
        end
      end

      # A target the walk can't go to ends it, so it is stored as the end; no target means the
      # next page.
      def target(page, goto)
        return { target_end: true } if goto == END_TARGET

        index = @page_index[page.id]
        target_index = goto.nil? ? index + 1 : @page_index[goto]
        return { target_end: true } if target_index.nil? || target_index <= index || target_index >= @pages.size

        { target_page_id: @pages[target_index].id }
      end
    end
  end
end
