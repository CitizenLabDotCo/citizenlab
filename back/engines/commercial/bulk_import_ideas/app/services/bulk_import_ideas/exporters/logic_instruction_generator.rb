# frozen_string_literal: true

module BulkImportIdeas::Exporters
  class LogicInstructionGenerator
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

    # Returns option title with letter prefix (A), B), C)...) for selection fields
    def option_title(field, option, index)
      title = option.title_multiloc[@locale]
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

    private

    def build_logic_maps
      @section_labels = {}
      @printable_fields.select(&:page?).each_with_index do |page, index|
        @section_labels[page.id] = logic_t('logic_section', letter: index_to_letter(index))
      end

      @questions = @printable_fields.reject(&:page?).index_by(&:id)
      program = FormLogic.compile(@printable_fields.select(&:id))
      @logic_pages = program['pages'].index_by { |page| page['id'] }
    end

    # A to Z, then AA, AB and so on, like spreadsheet columns
    def index_to_letter(index)
      index.times.reduce('A') { |letters, _| letters.next }
    end

    def build_logic_instructions(page_id, field_hashes)
      page = @logic_pages[page_id]
      return if page.nil?

      # The page default goes last: respondents follow it only when no question rule applies.
      lines = page['fields'].flat_map { |question_id| question_logic_instructions(page, question_id, field_hashes) }
      lines << page_logic_instruction(page['next']) if page['next']
      lines.compact.join('<br>').presence
    end

    def page_logic_instruction(target_id)
      if end_page?(target_id)
        "<em>#{logic_t('logic_no_further_questions')}</em>"
      else
        label = @section_labels[target_id]
        "<em>#{logic_t('logic_go_to_section', section: label)}</em>" if label
      end
    end

    # One line per answer on the printed form (each option or scale value, then no answer)
    # that jumps: the first jump of the page that only depends on this question and matches
    # that answer, as respondents would follow it.
    def question_logic_instructions(page, question_id, field_hashes)
      question = @questions[question_id]
      question_num = field_hashes.find { |f| f[:id] == question_id }&.dig(:question_number_int)
      return [] unless question && question_num

      jumps = jumps_using_only(page, question_id)
      return [] if jumps.empty?

      (printed_answers(question) + [:no_answer]).filter_map do |answer|
        answers = answer == :no_answer ? {} : { question_id => answer_value(question, answer) }
        jump = jumps.find { |j| FormLogic::Conditions.match?(j['when'], answers) }
        jump && answer_logic_instruction(question, answer, question_num, jump['goto'])
      end
    end

    def jumps_using_only(page, question_id)
      Array(page['jumps']).select do |jump|
        FormLogic::ReferenceWalker.references('jumps' => [jump])[:fields] == [question_id]
      end
    end

    def printed_answers(question)
      return (1..question.maximum.to_i).to_a if question.supports_linear_scale?

      question.options.map(&:answer_key)
    end

    def answer_value(question, answer)
      question.supports_multiple_selection? ? [answer] : answer
    end

    def answer_logic_instruction(question, answer, question_num, target_id)
      if answer == :no_answer
        return "<em>#{logic_t('logic_if_not_answered_end', question: question_num)}</em>" if end_page?(target_id)

        label = @section_labels[target_id]
        return label && "<em>#{logic_t('logic_if_not_answered_go_to', question: question_num, section: label)}</em>"
      end

      option = answer_label(question, answer)
      return unless option
      return "<em>#{logic_t('logic_if_answered_end', option: option, question: question_num)}</em>" if end_page?(target_id)

      label = @section_labels[target_id]
      "<em>#{logic_t('logic_if_answered_go_to', option: option, question: question_num, section: label)}</em>" if label
    end

    # The letter of an option as printed, or a scale value as it is.
    def answer_label(question, answer)
      return answer.to_s if answer.is_a?(Numeric)

      index = question.options.index { |option| option.answer_key == answer }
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
