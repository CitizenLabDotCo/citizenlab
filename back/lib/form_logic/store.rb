# frozen_string_literal: true

module FormLogic
  # The engine's logic as rows, so that every page, question and option it refers to is a
  # foreign key: a page's jumps are FormLogicJumps, the display of a page or question and the
  # required_if of a question are FormLogicFieldRules. Both have FormLogicConditions, with their
  # options in FormLogicConditionOptions.
  #
  # Rows are flat: a jump or field rule has a list of conditions combined with `match` (all or
  # any), and a field has at most one rule per action.
  #
  # The form builder, the API and `CustomField#logic` use the engine's logic of one page or
  # question: `read` gives it for every field of a form, `write!` stores it.
  module Store
    class UnsupportedLogic < StandardError; end

    module_function

    # Replaces the form's rows with `logic`: engine logic keyed by the id of the page or question
    # it belongs to.
    def write!(form, fields, logic)
      FormLogicJump.transaction { Writer.new(form, fields).call(logic) }
      form.forget_logic! if form.is_a?(CustomForm)
    end

    # The form's rows as engine logic, keyed like the input of `write!`. Takes the form or its id.
    # A jump to the end page is the end.
    def read(form)
      conditions = { conditions: { condition_options: :option } }
      jumps = FormLogicJump.where(form_id: form_id(form)).includes(conditions).to_a
      field_rules = FormLogicFieldRule.where(form_id: form_id(form)).includes(conditions).to_a
      logic = {}
      end_page_id = (CustomField.where(resource_type: 'CustomForm', resource_id: form_id(form), input_type: 'page', key: 'form_end').pick(:id) if jumps.any?(&:target_page_id))
      jumps.group_by(&:page_id).each { |page_id, jumps_of_page| logic[page_id] = read_page(jumps_of_page, end_page_id) }
      # A page can have a display rule next to its jumps.
      field_rules.group_by(&:field_id).each do |field_id, rules|
        (logic[field_id] ||= {}).merge!(rules.to_h { |rule| [rule.action, read_rule(rule)] })
      end
      logic
    end

    # Whether the form has any jump or field rule, in one query.
    def any?(form)
      jumps = FormLogicJump.where(form_id: form_id(form)).arel.exists
      field_rules = FormLogicFieldRule.where(form_id: form_id(form)).arel.exists
      CustomForm.where(id: form_id(form)).where(jumps.or(field_rules)).exists?
    end

    # Before a question or page is deleted: a rule that uses it is dropped as a whole, rather than
    # reinterpreted, as FormLogic::Pruner and the form builder do. A jump to it ends the survey, as
    # it did before.
    def forget_field!(field)
      forget_answer!(FormLogicCondition.where(source_field_id: field.id))
      FormLogicJump.where(target_page_id: field.id).update_all(target_page_id: nil, target_end: true)
    end

    # Before a matrix statement is deleted, like a deleted question.
    def forget_statement!(statement)
      forget_answer!(FormLogicCondition.where(source_statement_id: statement.id))
    end

    # Before an option is deleted: the option leaves the list. An answer for a deleted option counts
    # as any other answer, so an excluding list (`none_of`, `contains_other_than`) that is left
    # empty matches any answer. A rule with a `contains_all` condition on it, or with another
    # condition whose list is left empty, is dropped.
    def forget_option!(option)
      links = FormLogicConditionOption.where(option_id: option.id).includes(condition: %i[condition_options jump field_rule])
      dead = links.select do |link|
        condition = link.condition
        remaining = condition.condition_options.count { |other| other.option_id != option.id }
        next true if condition.operator == 'contains_all' || (remaining.zero? && Conditions::EXCLUDING_OPERATORS.exclude?(condition.operator))

        link.delete
        condition.update!(operator: 'present', value: nil) if remaining.zero?
        false
      end
      forget_rules!(dead.map(&:condition))
    end

    def forget_answer!(conditions)
      forget_rules!(conditions.includes(:jump, :field_rule))
    end

    def forget_rules!(conditions)
      conditions.map(&:rule).uniq.group_by(&:class).each { |rule_class, rules| rule_class.where(id: rules.map(&:id)).delete_all }
    end

    def form_id(form)
      form.is_a?(CustomForm) ? form.id : form
    end

    def read_page(jumps, end_page_id)
      result = {}
      jumps.sort_by(&:position).each do |jump|
        target = jump.target_end || jump.target_page_id == end_page_id ? END_TARGET : jump.target_page_id
        if jump.conditions.empty?
          # Jumps after one without conditions can never match.
          result['next'] = target
          break
        end
        (result['jumps'] ||= []) << { 'when' => read_rule(jump), 'goto' => target }
      end
      result
    end

    def read_rule(rule)
      { rule.match => rule.conditions.sort_by(&:position).map { |condition| read_condition(condition) } }
    end

    def read_condition(row)
      condition = { 'field' => row.source_field_id }
      condition['statement'] = row.source_statement_id if row.source_statement_id
      condition['op'] = row.operator
      if row.condition_options.any?
        condition['value'] = row.condition_options.map(&:option).sort_by(&:ordering).map(&:id)
      elsif !row.value.nil?
        condition['value'] = row.value
      end
      condition
    end

    class Writer
      def initialize(form, fields)
        @form = form
        # The writer doesn't use the fields' own logic, and reading it from records loads the
        # whole form's logic once per record.
        @fields = fields.map { |field| field.is_a?(Field) ? field : Field.from_custom_field(field, logic: {}) }
        @fields_by_id = @fields.index_by(&:id)
        @pages = @fields.select(&:page?)
        @page_index = @pages.each_with_index.to_h { |page, index| [page.id, index] }
      end

      def call(logic)
        FormLogicJump.where(form_id: @form.id).delete_all
        FormLogicFieldRule.where(form_id: @form.id).delete_all
        logic.each do |owner_id, owner_logic|
          owner = @fields_by_id[owner_id]
          next unless owner

          write_page(owner, owner_logic) if owner.page?
          write_field_rules(owner, owner_logic)
        end
      end

      private

      def write_page(page, logic)
        jumps = Array(logic['jumps']).map { |jump| [jump['when'], jump['goto']] }
        jumps << [nil, logic['next']] if logic.key?('next')
        position = 0
        jumps.each do |rule, goto|
          stored = rule && storable(rule)
          next if rule && !stored

          jump = FormLogicJump.create!(
            form_id: @form.id, page_id: page.id, position: position, match: stored&.first || 'all', **target(page, goto)
          )
          write_conditions(jump, stored&.last || [])
          position += 1
        end
      end

      # The display rule of a page or question, and the required_if rule of a question.
      def write_field_rules(owner, logic)
        actions = owner.page? ? %w[display] : %w[display required_if]
        actions.each do |action|
          next unless logic[action]

          stored = storable(logic[action])
          next unless stored

          rule = FormLogicFieldRule.create!(form_id: @form.id, field_id: owner.id, action: action, match: stored.first)
          write_conditions(rule, stored.last)
        end
      end

      # [match, conditions] for a rule; nil when a condition can't be stored (its question, its
      # statement or all its options are not in the form), which drops the rule.
      def storable(rule)
        conditions = Conditions.rule?(rule) ? Conditions.conditions_of(rule) : []
        raise UnsupportedLogic, "can't store #{rule.inspect}" if conditions.empty? || conditions.any? { |condition| !Conditions.condition?(condition) || !condition.key?('op') }

        stored = conditions.map { |condition| storable_condition(condition) }
        stored.all? ? [Conditions.match_of(rule), stored] : nil
      end

      def storable_condition(condition)
        source = @fields_by_id[condition['field']]
        return nil unless source&.question?
        return nil if condition.key?('statement') && source.statement_ids.exclude?(condition['statement'])
        return condition unless condition['value'].is_a?(Array) && source.options.any?

        option_ids = condition['value'] & source.option_ids
        return condition.merge('value' => option_ids) if option_ids.any?

        Conditions::EXCLUDING_OPERATORS.include?(condition['op']) ? Conditions.any_answer(condition) : nil
      end

      def write_conditions(rule, conditions)
        conditions.each_with_index do |condition, position|
          source = @fields_by_id[condition['field']]
          option_values = condition['value'].is_a?(Array) && source.options.any?
          row = rule.conditions.create!(
            position: position, operator: condition['op'], source_field_id: source.id,
            source_statement_id: condition['statement'], value: option_values ? nil : condition['value']
          )
          next unless option_values

          condition['value'].each { |option_id| FormLogicConditionOption.create!(condition: row, option_id: option_id) }
        end
      end

      # A target the walk can't go to ends it, so it is stored as the end, as is the end page; no
      # target means the next page.
      def target(page, goto)
        return { target_end: true } if goto == END_TARGET

        index = @page_index[page.id]
        target_index = goto.nil? ? index + 1 : @page_index[goto]
        return { target_end: true } if target_index.nil? || target_index <= index || target_index >= @pages.size
        return { target_end: true } if @pages[target_index].form_end?

        { target_page_id: @pages[target_index].id }
      end
    end
  end
end
