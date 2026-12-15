# frozen_string_literal: true

module Surveys
  # The results with the survey's logic. Each page result carries its jumps and its next page in the
  # engine's format (see back/lib/form_logic/README.md), with where each one leads in the results:
  # the number of the page it goes to, or "end" for the survey end, which has no page in the results.
  # The frontend works out which answers of a question lead where by matching them against the
  # jumps of its page, so question results carry no logic of their own.
  #
  # Filtering hides the results a jump skips. A jump has no id in the engine's format, so it is
  # referred to by its page and place: "<page id>:<index>" for a jump, "<page id>:next" for the
  # page's next page.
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
      return result unless survey_has_logic?

      page = logic_walker.pages.find { |walked| walked.id == field.id }
      return result unless page

      result[:logic] = {
        jumps: page.jumps.map { |jump| { when: jump['when'], goto: jump['goto'] } },
        next: page.next_target && { goto: page.next_target }
      }
      result
    end

    # Likewise, conditions name matrix statements by id, the results by key.
    def visit_matrix_linear_scale(field)
      result = super
      return result unless survey_has_logic?

      statement_ids = field.matrix_statements.to_h { |statement| [statement.key, statement.id] }
      result[:linear_scales].each { |key, scale| scale[:id] = statement_ids[key] }
      result
    end

    private

    # Conditions list option ids, the results option keys: the frontend needs both to match
    # answers against jumps.
    def get_option_multilocs(field)
      multilocs = super
      return multilocs if field.supports_linear_scale? || !survey_has_logic?

      option_ids = field.ordered_transformed_options.to_h { |option| [option.key, option.id] }
      multilocs.each { |key, multiloc| multiloc[:id] = option_ids[key] if option_ids[key] }
    end

    # Adds where each jump and next page leads, hides the results the jumps in `logic_ids` skip
    # and marks the questions and pages that only some respondents were shown.
    def add_logic_to_results(results, logic_ids)
      results_to_hide = []
      results = results.deep_dup.map do |result|
        field_id = result[:customFieldId]
        result[:shownForSomeAnswers] = true if logic_walker.display_condition(field_id)
        next result unless result[:inputType] == 'page' && result[:logic]

        result[:logic][:jumps].each_with_index do |jump, index|
          results_to_hide += add_target(results, field_id, jump, logic_ids.include?("#{field_id}:#{index}"))
        end
        next_page = result[:logic][:next]
        results_to_hide += add_target(results, field_id, next_page, logic_ids.include?("#{field_id}:next")) if next_page
        result
      end

      results.map do |result|
        result[:hidden] = results_to_hide.include?(result[:customFieldId])
        result
      end
    end

    # Adds the page number and the number of questions skipped to a jump or next page of the
    # page; returns the ids of the results it skips when it is filtered on. Respondents sent to the
    # end still answer the user fields, so those are not counted as skipped.
    def add_target(results, page_id, target, filtered)
      skipped = logic_skipped_field_ids(results, page_id, target[:goto])
      target[:numQuestionsSkipped] = skipped.count { |f| f[:question] == true }
      if logic_walker.survey_end?(target[:goto])
        target[:goto] = FormLogic::END_TARGET
      else
        target[:nextPageNumber] = @page_numbers[target[:goto]]
      end
      filtered ? skipped.pluck(:id) : []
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
  end
end
