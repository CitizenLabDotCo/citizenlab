# frozen_string_literal: true

module Surveys
  class ResultsWithLogicGenerator < ResultsGenerator
    def generate_result_for_field(field_id)
      # Adding logic only makes sense for the full result set
      raise NotImplementedError, 'This method is not implemented'
    end

    def generate_results(logic_ids: [])
      results = super()
      results[:results] = add_logic_to_results results[:results], logic_ids if survey_has_logic?
      results
    end

    def visit_page(field)
      result = super
      next_page_id = logic_walker.pages.find { |page| page.id == field.id }&.next_target
      result[:logic][:nextPageId] = next_page_id if next_page_id
      result
    end

    def visit_number(field)
      result = super
      result[:logic] = number_logic(field)
      result
    end

    private

    def core_field_attributes(field, response_count: nil)
      super.merge({
        logic: {}
      })
    end

    def build_select_response(answers, field)
      super.merge({
        logic: get_option_logic(field)
      })
    end

    # Where each answer to the question leads, from the jumps of its page that only depend on
    # this question. Only answers that jump are returned.
    def get_option_logic(field)
      jumps = question_jumps(field)
      return {} if jumps.empty?

      target_for = lambda do |answer|
        answers = answer.nil? ? {} : { field.id => answer }
        logic_walker.matching_jump(jumps, answers)&.dig('goto')
      end

      option_logic = answer_options(field).each_with_object({}) do |option, accu|
        next_page_id = target_for.call(option[:answer])
        accu[option[:key]] = { id: option[:id], nextPageId: next_page_id } if next_page_id
      end

      no_answer_page_id = target_for.call(nil)
      option_logic['no_answer'] = { id: "#{field.id}_no_answer", nextPageId: no_answer_page_id } if no_answer_page_id

      option_logic.present? ? { answer: option_logic } : {}
    end

    # A number question has no answers to list, so each of its jumps is listed with the condition
    # it checks, keyed by its position in the page's rules.
    def number_logic(field)
      rules = question_jumps(field).each_with_index.to_h do |jump, index|
        rule = { id: "#{field.id}_rule_#{index}", nextPageId: jump['goto'], op: jump['when']['op'] }
        rule[:value] = jump['when']['value'] if jump['when'].key?('value')
        [index.to_s, rule]
      end
      rules.present? ? { answer: rules } : {}
    end

    def question_jumps(field)
      Array(logic_walker.page_of(field.id)&.jumps).select do |jump|
        FormLogic::ReferenceWalker.references('jumps' => [jump])[:fields] == [field.id]
      end
    end

    def answer_options(field)
      if field.supports_linear_scale?
        # Create a unique ID for this linear scale option in the full results so we can filter logic
        (1..field.maximum).map { |value| { id: "#{field.id}_#{value}", key: value, answer: value } }
      else
        multiple = field.supports_multiple_selection?
        field.ordered_options.map do |option|
          { id: option.id, key: option.key, answer: multiple ? [option.answer_key] : option.answer_key }
        end
      end
    end

    # Replace logicNextPageId with logicNextPageNumber & add number used by FE in logic tooltip
    # Add hidden flag to results based on logic ids supplied for filtering
    # Mark the questions and pages that only some respondents were shown
    def add_logic_to_results(results, logic_ids)
      results_to_hide = []
      results = results.deep_dup.map do |result|
        field_id = result[:customFieldId]
        result[:shownForSomeAnswers] = true if logic_walker.display_condition(field_id)
        if supports_page_logic? result[:inputType]
          # Transform page logic
          logic_next_page_id = result[:logic][:nextPageId]
          if logic_next_page_id
            logic_skipped_fields = logic_skipped_field_ids(results, field_id, logic_next_page_id)
            result[:logic] = {
              nextPageNumber: @page_numbers[logic_next_page_id],
              numQuestionsSkipped: logic_skipped_fields.count { |f| f[:question] == true }
            }
            if logic_ids.include?(field_id)
              results_to_hide += logic_skipped_fields.pluck(:id)
            end
          end
        elsif supports_question_logic? result[:inputType]
          # Transform select option logic
          result[:logic][:answer]&.each_value do |answer|
            logic_next_page_id = answer[:nextPageId]
            if logic_next_page_id
              logic_skipped_fields = logic_skipped_field_ids(results, field_id, logic_next_page_id)
              answer[:nextPageNumber] = @page_numbers[logic_next_page_id]
              answer[:numQuestionsSkipped] = logic_skipped_fields.count { |f| f[:question] == true }
              answer.delete(:nextPageId)
              if logic_ids.include?(answer[:id])
                results_to_hide += logic_skipped_fields.pluck(:id)
              end
            end
          end
        end

        result
      end

      # Now hide any results which should be hidden by the logic ids supplied for filtering
      results.map do |result|
        result[:hidden] = results_to_hide.include?(result[:customFieldId])
        result
      end
    end

    def logic_skipped_field_ids(results, field_id, goto_page_id)
      skip = false
      skip_from_next_page = false
      skip_fields = []
      results.each do |r|
        if r[:customFieldId] == goto_page_id
          skip = false
          skip_from_next_page = false
        end
        skip = true if skip_from_next_page && r[:inputType] == 'page'
        skip_fields << { id: r[:customFieldId], question: r[:inputType] != 'page' } if skip
        skip_from_next_page = true if r[:customFieldId] == field_id
      end
      skip_fields
    end

    def supports_question_logic?(input_type)
      %w[select multiselect linear_scale multiselect_image rating sentiment_linear_scale number].include? input_type
    end

    def supports_page_logic?(input_type)
      input_type == 'page'
    end
  end
end
