# frozen_string_literal: true

module BulkImportIdeas::Exporters
  class LogicInstructionGenerator
    # The operators of a condition on a matrix statement.
    STATEMENT_JUMP_OPERATORS = FormLogic::Conditions.operators_for('matrix_linear_scale').freeze

    def initialize(printable_fields, all_fields, locale)
      @printable_fields = printable_fields
      @all_fields = all_fields
      @locale = locale
      build_logic_maps
    end

    # Returns the title with section label prefix for pages
    def field_title(field, default_title)
      return default_title unless field.page?

      section_label = @section_labels[field.id]
      return default_title if section_label.blank?

      raw_title = field.title_multiloc[@locale]
      raw_title.present? ? "#{section_label}: #{raw_title}" : section_label
    end

    # Returns option title with letter prefix (A), B), C)...) for selection fields. Like the
    # question's title, it falls back to another language.
    def option_title(field, option, index)
      title = I18n.with_locale(@locale) { MultilocService.new.t(option.title_multiloc) }
      if field.supports_single_selection? || field.supports_multiple_selection?
        title = "#{index_to_letter(index)}) #{title}"
      end
      title
    end

    # Attach logic instruction HTML to the last field before each page boundary
    def attach_logic_instructions(fields)
      page_groups = fields.slice_before { |f| f[:input_type] == 'page' }.to_a

      page_groups.each do |group|
        page_field = group.find { |f| f[:input_type] == 'page' }
        next unless page_field

        instructions_html = build_logic_instructions(page_field[:id], fields)
        next if instructions_html.blank?

        # Attach to the last question, or to the page itself if there are no questions
        target = group.reverse.find { |f| f[:input_type] != 'page' } || page_field
        target[:logic_instructions] = instructions_html
      end
    end

    # Attach the display condition of each question and page, printed under its title. Only the
    # conditions the form builder can make are printed.
    def attach_display_instructions(fields)
      fields.each do |field|
        instruction = display_instruction(field, fields)
        next unless instruction

        instruction = [instruction, skipped_section_instruction(field[:id])].compact.join('<br>') if field[:input_type] == 'page'
        field[:display_instruction] = instruction
      end
    end

    private

    def build_logic_maps
      @section_labels = {}
      @printable_fields.select(&:page?).each_with_index do |page, index|
        @section_labels[page.id] = logic_t('logic_section', letter: index_to_letter(index))
      end

      @page_ids = @printable_fields.select(&:page?).map(&:id)
      @questions = @printable_fields.reject(&:page?).index_by(&:id)
      @walker = FormLogic.walker(@printable_fields.select(&:id))
      @logic_pages = @walker.pages.index_by(&:id)
    end

    # A to Z, then AA, AB and so on, like spreadsheet columns
    def index_to_letter(index)
      index.times.reduce('A') { |letters, _| letters.next }
    end

    def build_logic_instructions(page_id, field_hashes)
      page = @logic_pages[page_id]
      return if page.nil?

      # The page default goes last: respondents follow it only when no question rule applies.
      lines = if page.jumps.any? { |jump| needs_rule_lines?(jump['when']) }
        rule_logic_instructions(page, field_hashes)
      else
        question_logic_instructions(page, field_hashes)
      end
      lines = lines.compact
      lines << page_logic_instruction(page.next_target, otherwise: lines.any?) if page.next_target
      lines.compact.join('<br>').presence
    end

    # After the question rules, the page default starts with "Otherwise", as it only applies when
    # none of them does.
    def page_logic_instruction(target_id, otherwise:)
      prefix = otherwise ? 'logic_otherwise_' : 'logic_'
      return logic_line("#{prefix}no_further_questions") if end_page?(target_id)

      label = @section_labels[target_id]
      logic_line("#{prefix}go_to_section", section: label) if label
    end

    # Where respondents go when a section isn't for them: the section after it, as a hidden page is
    # skipped with its jumps and default.
    def skipped_section_instruction(page_id)
      next_page_id = @page_ids[@page_ids.index(page_id) + 1]
      next_page_id && page_logic_instruction(next_page_id, otherwise: true)
    end

    # One line per answer on the printed form (each option or scale value, then no answer) that
    # jumps, with the first jump of the page that only depends on this question and matches that
    # answer, as respondents would follow it. A number or matrix question has too many answers to
    # list, so each of its jumps gets a line. When lines that can apply together go to different
    # places (answers to two questions, or several ticked options), they are printed in the order
    # respondents follow them, after saying that only the first that applies counts. Answers of a
    # question that go to the same place share a line, as long as that keeps this order.
    def question_logic_instructions(page, field_hashes)
      entries = page.question_ids.flat_map { |question_id| question_entries(page, question_id) }
      entries = entries.select { |entry| condition_jump_line(entry[:condition], entry[:goto], field_hashes) }
      conflict = conflicting?(entries)
      entries = entries.sort_by.with_index { |entry, position| [entry[:index], position] } if conflict
      lines = merge_answers(entries, adjacent_only: conflict).map do |entry|
        condition_jump_line(entry[:condition], entry[:goto], field_hashes)
      end
      return lines unless conflict

      [first_that_applies_line(entries, field_hashes), *lines]
    end

    # Joins the lines on answers of the same question that go to the same place into one line on
    # all of them, in the order of the printed answers. With adjacent_only, only lines next to each
    # other are joined, so the order respondents follow them stays the same.
    def merge_answers(entries, adjacent_only:)
      groups = entries.each_with_object([]) do |entry, result|
        candidates = adjacent_only ? result.last(1) : result
        group = entry[:position] && candidates.find { |other| other.first[:position] && same_place?(other.first, entry) }
        group ? group << entry : result << [entry]
      end
      groups.map do |group|
        values = group.sort_by { |entry| entry[:position] || 0 }.flat_map { |entry| Array(entry[:condition]['value']) }
        group.one? ? group.first : group.first.merge(condition: group.first[:condition].merge('value' => values))
      end
    end

    def same_place?(entry, other)
      entry[:question_id] == other[:question_id] && entry[:goto] == other[:goto]
    end

    def question_entries(page, question_id)
      question = @questions[question_id]
      jumps = question ? jumps_using_only(page, question_id) : []
      return [] if jumps.empty?

      if %w[number matrix_linear_scale].include?(question.input_type)
        return jumps.filter_map do |jump|
          condition = single_condition(jump['when'])
          condition && jump_entry(page, question, condition, jump, single_answer: false)
        end
      end

      multiple = question.supports_multiple_selection?
      (printed_answers(question) + [nil]).each_with_index.filter_map do |(answer, value), position|
        answers = {}
        answers[question_id] = multiple ? [answer] : answer unless answer.nil?
        jump = @walker.matching_jump(jumps, answers)
        next unless jump

        entry = jump_entry(page, question, answer_condition(question, value, answer.nil?), jump, single_answer: !multiple)
        answer.nil? ? entry : entry.merge(position: position)
      end
    end

    # The answers on the printed form, as respondents give them (option keys or scale values),
    # with the value a condition on them lists (option ids or scale values).
    def printed_answers(question)
      return (1..question.maximum.to_i).map { |value| [value, value] } if question.supports_linear_scale?

      question.options.map { |option| [option.answer_key, option.id] }
    end

    def answer_condition(question, value, no_answer)
      return { 'field' => question.id, 'op' => 'absent' } if no_answer

      { 'field' => question.id, 'op' => question.supports_multiple_selection? ? 'contains_any' : 'one_of', 'value' => [value] }
    end

    # single_answer: the line is about one answer of a question that takes only one, so it never
    # applies together with another line of that question. position: the place of the answer on
    # the printed form, for a line on an option or scale value.
    def jump_entry(page, question, condition, jump, single_answer:)
      {
        question_id: question.id,
        condition: condition,
        goto: jump['goto'],
        index: page.jumps.index { |page_jump| page_jump.equal?(jump) },
        absent: condition['op'] == 'absent',
        single_answer: single_answer
      }
    end

    def conflicting?(entries)
      entries.combination(2).any? { |a, b| a[:goto] != b[:goto] && apply_together?(a, b) }
    end

    # Whether one answer to the page can match both lines. Not answering a question (or a matrix
    # statement) rules out every line on an answer to it.
    def apply_together?(entry, other)
      return true if entry[:question_id] != other[:question_id]
      return true if entry[:condition]['statement'] != other[:condition]['statement']
      return entry[:absent] && other[:absent] if entry[:absent] || other[:absent]

      !entry[:single_answer]
    end

    def first_that_applies_line(entries, field_hashes)
      question_ids = entries.pluck(:question_id).uniq
      return logic_line('logic_rules_first_that_applies') unless question_ids.one?

      logic_line('logic_number_first_that_applies', question: question_number(question_ids.first, field_hashes))
    end

    def question_number(question_id, field_hashes)
      field_hashes.find { |f| f[:id] == question_id }&.dig(:question_number_int)
    end

    # Listing which single answer jumps where can't show several conditions, or a condition that
    # depends on several options ticked together: all of them ticked, or none of them ticked on a
    # multiple choice question (ticking one of them as well stops the jump).
    def needs_rule_lines?(rule)
      condition = single_condition(rule)
      return true if condition.nil?
      return Array(condition['value']).size > 1 if condition['op'] == 'contains_all'

      condition['op'] == 'none_of' && @questions[condition['field']]&.supports_multiple_selection?
    end

    # The answers to several questions can't be listed, so on a page with a rule on several
    # conditions, or one that no single answer matches, each rule gets its lines, in the order
    # respondents follow them.
    def rule_logic_instructions(page, field_hashes)
      rules = page.jumps.filter_map { |jump| rule_logic_instruction(jump, field_hashes) }
      return rules if rules.size < 2

      ["<em>#{logic_t('logic_rules_first_that_applies')}</em>", *rules]
    end

    # A rule on one condition is a single sentence; a rule on several lists its conditions under a
    # line saying whether all or one of them must apply.
    def rule_logic_instruction(jump, field_hashes)
      rule = jump['when']
      return unless FormLogic::Conditions.rule?(rule)

      condition = single_condition(rule)
      return condition_jump_line(condition, jump['goto'], field_hashes) if condition

      conditions = condition_lines(FormLogic::Conditions.conditions_of(rule), field_hashes)
      return unless conditions

      lead = { 'all' => 'if_all_apply', 'any' => 'if_any_apply' }.fetch(FormLogic::Conditions.match_of(rule))
      return [logic_line("logic_#{lead}_end"), *conditions].join('<br>') if end_page?(jump['goto'])

      label = @section_labels[jump['goto']]
      label && [logic_line("logic_#{lead}_go_to", section: label), *conditions].join('<br>')
    end

    # "If <condition>, go to <section> next." for a jump on one condition, or nil when the
    # condition or its target can't be printed.
    def condition_jump_line(condition, target_id, field_hashes)
      key, params = condition_jump_key(condition, field_hashes)
      return unless key
      return logic_line("logic_if_#{key}_end", **params) if end_page?(target_id)

      label = @section_labels[target_id]
      logic_line("logic_if_#{key}_go_to", **params, section: label) if label
    end

    # The message of a jump on the condition, as in `logic_if_<key>_go_to`, and its parameters.
    def condition_jump_key(condition, field_hashes)
      return unless condition.is_a?(Hash)

      source = @questions[condition['field']]
      question_num = field_hashes.find { |f| f[:id] == condition['field'] }&.dig(:question_number_int)
      operator = condition['op']
      return unless source && question_num
      return statement_jump_key(source, condition, question_num) if condition.key?('statement')
      return ["number_#{operator}", { question: question_num, value: number_label(condition['value']) }] if FormLogic::Conditions.number_comparison?(operator, source.input_type)
      return unless FormLogic::Conditions.operators_for(source.input_type).include?(operator)
      return [operator == 'absent' ? 'not_answered' : operator, { question: question_num }] if FormLogic::Conditions.valueless?(operator)

      labels = Array(condition['value']).map { |value| value_label(source, value) }
      return if labels.empty? || labels.any?(&:nil?)

      variant = display_variant(operator, labels.size, source)
      [variant == 'answered_option' ? 'answered' : variant, { question: question_num, option: labels.first, options: labels.join(', ') }]
    end

    def statement_jump_key(source, condition, question_num)
      statement = statement_title(source, condition['statement'])
      operator = condition['op']
      return unless statement && STATEMENT_JUMP_OPERATORS.include?(operator)
      return ["statement_#{operator}", { question: question_num, statement: statement }] if FormLogic::Conditions.valueless?(operator)

      values = Array(condition['value']).map { |value| scale_label(source, value) }
      return if values.empty?

      variant = operator == 'one_of' && values.one? ? 'answered_option' : operator
      ["statement_#{variant}", { question: question_num, statement: statement, value: values.first, values: values.join(', ') }]
    end

    # One line per condition, or nil when one of them can't be printed.
    def condition_lines(conditions, field_hashes)
      lines = conditions.map { |condition| condition_sentence(condition, field_hashes) }
      lines.map { |line| "&bull; <em>#{line}</em>" } if lines.any? && lines.all?
    end

    def condition_sentence(condition, field_hashes)
      return unless condition.is_a?(Hash)

      source = @questions[condition['field']]
      question_num = field_hashes.find { |f| f[:id] == condition['field'] }&.dig(:question_number_int)
      operator = condition['op']
      return unless source && question_num
      return statement_condition_sentence(source, condition, question_num) if condition.key?('statement')
      return logic_t("logic_condition_number_#{operator}", question: question_num, value: number_label(condition['value'])) if FormLogic::Conditions.number_comparison?(operator, source.input_type)
      return unless FormLogic::Conditions.operators_for(source.input_type).include?(operator)
      return logic_t("logic_condition_#{operator}", question: question_num) if FormLogic::Conditions.valueless?(operator)

      labels = Array(condition['value']).map { |value| value_label(source, value) }
      return if labels.empty? || labels.any?(&:nil?)

      logic_t("logic_condition_#{display_variant(operator, labels.size, source)}", question: question_num, option: labels.first, options: labels.join(', '))
    end

    def statement_condition_sentence(source, condition, question_num)
      statement = statement_title(source, condition['statement'])
      operator = condition['op']
      return unless statement && STATEMENT_JUMP_OPERATORS.include?(operator)
      return logic_t("logic_condition_statement_#{operator}", question: question_num, statement: statement) if FormLogic::Conditions.valueless?(operator)

      labels = Array(condition['value']).map { |value| scale_label(source, value) }
      return if labels.empty?

      variant = display_variant(operator, labels.size, source)
      logic_t("logic_condition_statement_#{variant}", question: question_num, statement: statement, option: labels.first, options: labels.join(', '))
    end

    # The rule's condition when it has only one, which prints like the per-question rules of the
    # form builder without advanced survey logic.
    def single_condition(rule)
      return unless FormLogic::Conditions.rule?(rule)

      conditions = FormLogic::Conditions.conditions_of(rule)
      conditions.first if conditions.one? && FormLogic::Conditions.condition?(conditions.first)
    end

    def logic_line(key, **params)
      "<em>#{logic_t(key, **params)}</em>"
    end

    # The statement's title as printed, escaped as it goes into the instruction's HTML.
    def statement_title(question, statement_id)
      statement = question.matrix_statements.find { |s| s.id == statement_id }
      statement && ERB::Util.html_escape(I18n.with_locale(@locale) { MultilocService.new.t(statement.title_multiloc) })
    end

    # A matrix column as printed: its label, or its number when it has none.
    def scale_label(question, value)
      ERB::Util.html_escape(question.nth_linear_scale_multiloc(value)&.dig(@locale).presence || value.to_s)
    end

    # Written as the form's language writes numbers, without a zero decimal part: 18.0 prints as
    # 18, and 1250.5 as 1,250.5 in English and 1.250,5 in Dutch.
    def number_label(value)
      return if value.nil?

      value = value.to_i if value.is_a?(Float) && value == value.to_i
      ActiveSupport::NumberHelper.number_to_delimited(value, locale: @locale)
    end

    def jumps_using_only(page, question_id)
      page.jumps.select do |jump|
        FormLogic::ReferenceWalker.references('jumps' => [jump])[:fields] == [question_id]
      end
    end

    def display_instruction(field, field_hashes)
      rule = @walker.display_condition(field[:id])
      return unless FormLogic::Conditions.rule?(rule)

      subject = field[:input_type] == 'page' ? 'section' : 'question'
      condition = single_condition(rule)
      return rule_display_instruction(subject, rule, field_hashes) unless condition

      source = @questions[condition['field']]
      question_num = field_hashes.find { |f| f[:id] == condition['field'] }&.dig(:question_number_int)
      return unless source && question_num && FormLogic::Conditions.operators_for(source.input_type).include?(condition['op'])

      return statement_display_instruction(subject, source, condition, question_num) if condition.key?('statement')
      return "<em>#{logic_t("logic_show_#{subject}_if_#{condition['op']}", question: question_num)}</em>" if FormLogic::Conditions.valueless?(condition['op'])
      if FormLogic::Conditions.number_comparison?(condition['op'], source.input_type)
        return "<em>#{logic_t("logic_show_#{subject}_if_number_#{condition['op']}", question: question_num, value: number_label(condition['value']))}</em>"
      end

      labels = Array(condition['value']).map { |value| value_label(source, value) }
      return if labels.empty? || labels.any?(&:nil?)

      key = "logic_show_#{subject}_if_#{display_variant(condition['op'], labels.size, source)}"
      "<em>#{logic_t(key, question: question_num, option: labels.first, options: labels.join(', '))}</em>"
    end

    def rule_display_instruction(subject, rule, field_hashes)
      match = FormLogic::Conditions.match_of(rule)
      conditions = FormLogic::Conditions.conditions_of(rule)
      return unless conditions.all? { |condition| builder_display_condition?(condition) }

      lines = condition_lines(conditions, field_hashes)
      lines && [logic_line("logic_show_#{subject}_if_#{match}_apply"), *lines].join('<br>')
    end

    def builder_display_condition?(condition)
      source = FormLogic::Conditions.condition?(condition) && @questions[condition['field']]
      source.present? && FormLogic::Conditions.operators_for(source.input_type).include?(condition['op'])
    end

    def statement_display_instruction(subject, source, condition, question_num)
      statement = statement_title(source, condition['statement'])
      return unless statement

      labels = Array(condition['value']).map { |value| scale_label(source, value) }
      valueless = FormLogic::Conditions.valueless?(condition['op'])
      return if labels.empty? && !valueless

      variant = valueless ? condition['op'] : display_variant(condition['op'], labels.size, source)

      key = "logic_show_#{subject}_if_statement_#{variant}"
      "<em>#{logic_t(key, question: question_num, statement: statement, option: labels.first, options: labels.join(', '))}</em>"
    end

    # One message per operator, and a shorter one when the condition lists a single answer.
    # `none_of` on a multiple choice question is about ticking, so it has its own messages.
    def display_variant(operator, count, source)
      return 'ticked_something_other_than' if operator == 'contains_other_than'
      if operator == 'none_of' && source.supports_multiple_selection?
        return count == 1 ? 'ticked_other_than_option' : 'ticked_none_of'
      end
      return { 'one_of' => 'answered_option', 'none_of' => 'answered_other_than_option' }.fetch(operator, 'ticked_option') if count == 1

      operator
    end

    # The letter of an option as printed, from its id, or a scale value as it is.
    def value_label(question, value)
      return value.to_s if value.is_a?(Numeric)

      index = question.options.index { |option| option.id == value }
      index_to_letter(index) if index
    end

    def end_page?(page_id)
      page_id == FormLogic::END_TARGET || @all_fields.find { |f| f.id == page_id }&.form_end_page?
    end

    def logic_t(key, **params)
      I18n.with_locale(@locale) { I18n.t("form_builder.pdf_export.#{key}", **params) }
    end
  end
end
