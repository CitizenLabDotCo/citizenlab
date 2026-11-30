# frozen_string_literal: true

# Base class for generating survey results - others inherit as follows:
# - ResultsWithGroupGenerator - allow grouping of single results
# - ResultsWithDateGenerator - allow filtering by year and quarter
# - ResultsWithLogicGenerator - apply survey logic to the results

module Surveys
  class ResultsGenerator < FieldVisitorService
    # options_sort_order: 'count' (default) sorts options by count descending, 'original' preserves option order
    # exclude_admins_and_moderators: true leaves out inputs of users with an admin or moderator role
    def initialize(phase, structure_by_category: false, options_sort_order: 'count', exclude_admins_and_moderators: false)
      super()
      @phase = phase
      @options_sort_order = options_sort_order
      @exclude_admins_and_moderators = exclude_admins_and_moderators
      form = phase.custom_form || CustomForm.new(participation_context: phase)
      @fields = IdeaCustomFieldsService.new(form).survey_results_fields(structure_by_category:)
      @locales = AppConfiguration.instance.settings('core', 'locales')
      @all_inputs = phase.ideas.supports_survey.published
      @all_inputs = @all_inputs.excluding_admin_and_moderator_authors if exclude_admins_and_moderators
      @structure_by_category = structure_by_category
    end

    # Get the results for a single survey question
    def generate_result_for_field(field_id)
      field = find_question(field_id)
      result = visit field
      add_averages([result]).first
    end

    # Get the results for all survey questions
    def generate_results
      results = fields.filter_map { |f| visit f }
      if results.present?
        results = add_question_numbers_to_results results
        results = add_page_response_count_to_results results
        results = add_averages results
        results = cleanup_results results
      end

      {
        results: results,
        totalSubmissions: @all_inputs.size
      }
    end

    def visit_number(field)
      responses = base_responses(field)
      response_count = responses.size

      core_field_attributes(field, response_count:).merge({
        numberResponses: responses
      })
    end

    def visit_select(field)
      visit_select_base(field)
    end

    def visit_multiselect(field)
      visit_select_base(field)
    end

    def visit_multiselect_image(field)
      visit_select_base(field)
    end

    def visit_ranking(field)
      core_field_attributes(field).merge({
        average_rankings: field.average_rankings(inputs(field)),
        rankings_counts: field.rankings_counts(inputs(field)),
        multilocs: get_multilocs(field)
      })
    end

    def visit_text(field)
      answers = get_text_responses(field)
      response_count = answers.size

      core_field_attributes(field, response_count:).merge({
        textResponses: answers
      })
    end

    def visit_multiline_text(field)
      visit_text(field)
    end

    def visit_linear_scale(field)
      visit_select_base(field)
    end

    def visit_matrix_linear_scale(field)
      core_field_attributes(field).merge({
        multilocs: { answer: build_scaled_input_multilocs(field) },
        linear_scales: matrix_linear_scale_statements(field)
      })
    end

    def visit_rating(field)
      visit_select_base(field)
    end

    def visit_sentiment_linear_scale(field)
      visit_select_base(field)
    end

    def visit_file_upload(field)
      file_ids = CustomFieldAnswer.main_for(field)
        .where(answerable_id: inputs(field))
        .pluck(Arel.sql("value ->> 'id'"))

      files = ::Files::FileAttachment.where(id: file_ids).map do |attachment|
        { name: attachment.file.name, url: attachment.file.content.url }
      end

      files.concat(IdeaFile.where(id: file_ids).map do |file|
        { name: file.name, url: file.file.url }
      end)

      core_field_attributes(field, response_count: files.size).merge(files: files)
    end

    def visit_shapefile_upload(field)
      visit_file_upload(field)
    end

    def visit_point(field)
      responses_to_geographic_input_type(field)
    end

    def visit_line(field)
      responses_to_geographic_input_type(field)
    end

    def visit_polygon(field)
      responses_to_geographic_input_type(field)
    end

    def visit_multipoint(field)
      responses_to_geographic_input_type(field)
    end

    def visit_page(field)
      core_field_attributes(field, response_count: 0) # Response count gets updated later by looking at all the results
    end

    private

    attr_reader :phase, :fields, :locales

    def survey_has_logic?
      return false if @structure_by_category # If structuring by category (community monitor only) then logic will never work

      @survey_has_logic ||= fields.any? { |field| field.logic != {} && field.logic != { 'rules' => [] } }
    end

    # Build a hash of field IDs to an array of input IDs that will have actually seen field based on logic
    # This enables us to accurately calculate the totalResponseCount for each field
    def seen_field_responses
      @seen_field_responses ||= begin
        # First nest the input_fields inside pages to make logic easier to process
        current_page = nil
        pages = {}
        fields.each do |field|
          current_page = field.id if field.input_type == 'page'
          pages[current_page] ||= []
          pages[current_page] << field
        end

        all_page_ids = pages.keys.compact

        # Next build the responses with an array of input IDs that were seen for each field based on logic & values
        @all_inputs.includes(:custom_field_answers).each_with_object({}) do |input, seen|
          next_page_id = nil
          pages.each do |page_id, fields_on_page|
            next unless next_page_id.nil? || page_id == next_page_id

            # Define the default next page if no logic changes it
            next_page_id = all_page_ids[all_page_ids.index(page_id) + 1]

            fields_on_page.each do |field|
              seen[field.id] ||= []
              seen[field.id] << input.id

              # Is there a different next page based on logic?
              next if field.page? && page_default_ignored?(field)

              next_logic_page_id = next_page_id_from_logic(field, input, all_page_ids)
              next_page_id = next_logic_page_id if next_logic_page_id
            end
          end
        end
      end
    end

    # Like the survey form: a page's default next page only applies when no question on the
    # page has rules.
    def page_default_ignored?(page)
      questions = fields.drop(fields.index(page) + 1).take_while { |field| !field.page? }
      questions.any? { |question| question.logic['rules'].present? }
    end

    def next_page_id_from_logic(field, input, all_page_ids)
      return if field.logic.blank?

      # Any page logic that will change the next page?
      return field.logic['next_page_id'] if field.page?

      # Options / Linear scale logic
      field_value = input.answer_for_key(field.key)&.value

      # Like the form, an empty answer is no answer
      return goto_page_id(field, 'no_answer') if field_value.blank?
      return furthest_multiselect_target(field, field_value, all_page_ids) if field_value.is_a? Array
      return scale_target(field, field_value) if field.supports_linear_scale?

      option_id = field.options.find { |o| o.key == field_value }&.id
      return if option_id.nil? # A deleted option matches no rule, like in the form

      goto_page_id(field, option_id) || goto_page_id(field, 'any_other_answer')
    end

    # Like the form, a rule stored as a string matches the number, and any_other_answer only
    # covers the values on the scale.
    def scale_target(field, value)
      rule = (field.logic['rules'] || []).find do |r|
        r['if'] == value || (r['if'].is_a?(String) && r['if'] == value.to_s)
      end
      return rule['goto_page_id'] if rule
      return unless value.is_a?(Integer) && value.between?(1, field.maximum.to_i)

      goto_page_id(field, 'any_other_answer')
    end

    # Multiple options selected (multiselect - legacy support): like the form, the furthest
    # target of every matching rule wins, any_other_answer included.
    def furthest_multiselect_target(field, field_value, all_page_ids)
      option_ids = field.options.select { |o| field_value.include?(o.key) }.map(&:id)
      return if option_ids.empty? # Only deleted options, which match no rule, like in the form

      rules = field.logic['rules'] || []
      matching = rules.select { |rule| option_ids.include?(rule['if']) }
      if option_ids.any? { |id| rules.none? { |rule| rule['if'] == id } }
        matching += rules.select { |rule| rule['if'] == 'any_other_answer' }
      end
      matching.pluck('goto_page_id').max_by { |id| all_page_ids.index(id) || -1 }
    end

    # The page a logic rule of the field jumps to when the answer matches the rule key.
    def goto_page_id(field, rule_key)
      field.logic['rules']&.find { |r| r['if'] == rule_key }&.dig('goto_page_id')
    end

    def field_seen_count(field)
      return @all_inputs.size unless survey_has_logic?

      seen_field_responses[field.id]&.count || 0
    end

    # Pre-filters inputs based on logic if there is any logic
    def inputs(field)
      return @all_inputs unless survey_has_logic?

      input_ids = seen_field_responses[field.id]
      @all_inputs.where(id: input_ids)
    end

    def core_field_attributes(field, response_count: nil)
      response_count ||= base_responses(field).size
      {
        inputType: field.input_type,
        question: field.title_multiloc,
        description: field.description_multiloc,
        customFieldId: field.id,
        required: field.required,
        grouped: false,
        hidden: false,
        totalResponseCount: field_seen_count(field),
        questionResponseCount: response_count,
        pageNumber: nil,
        questionNumber: nil,
        questionCategory: field.question_category
      }
    end

    def base_responses(field)
      CustomFieldAnswer.main_for(field)
        .where(answerable_id: inputs(field))
        .pluck(:value)
        .map { { answer: it } }
    end

    def visit_select_base(field)
      answers = construct_select_answers(counts_by_value(field), field)

      # Build response
      build_select_response(answers, field)
    end

    # How many times each value was answered, with a nil count for the inputs
    # that did not answer. Multiple selections count once per selected option.
    def counts_by_value(field)
      raise "Unsupported field type: #{field.input_type}" if !field.supports_selection?

      answers = CustomFieldAnswer.main_for(field).where(answerable_id: inputs(field))
      if field.supports_multiple_selection?
        counts = answers.per_selection.group('selections.selection').count
        counts[nil] = (counts[nil] || 0) + field_seen_count(field) - answered_count(field)
      else
        counts = answers.group(:value).count
        counts[nil] = (counts[nil] || 0) + field_seen_count(field) - counts.values.sum
      end
      counts
    end

    def answered_count(field)
      @answered_count ||= {}
      @answered_count[field.id] ||= CustomFieldAnswer.main_for(field).where(answerable_id: inputs(field)).count
    end

    def build_select_response(answers, field)
      question_response_count = if field.supports_multiple_selection?
        answered_count(field)
      else
        answers.reject { |a| a[:answer].nil? }.pluck(:count).sum
      end

      # Sort answers correctly
      if @options_sort_order == 'count' && !field.supports_linear_scale?
        answers = answers.sort_by { |a| -a[:count] }
      end
      answers = answers.sort_by { |a| a[:answer] == 'other' ? 1 : 0 } # other should always be last

      attributes = core_field_attributes(field, response_count: question_response_count).merge({
        totalPickCount: answers.pluck(:count).sum,
        answers: answers,
        multilocs: get_multilocs(field)
      })

      attributes[:textResponses] = get_text_responses(field, additional_text_question_key: field.additional_text_question_key) if field.additional_text_question_key

      attributes
    end

    def get_multilocs(field)
      { answer: get_option_multilocs(field) }
    end

    def get_option_multilocs(field)
      if field.supports_linear_scale?
        return build_scaled_input_multilocs(field)
      end

      field.ordered_transformed_options.each_with_object({}) do |option, accu|
        option_detail = { title_multiloc: option.title_multiloc }
        option_detail[:image] = option.image&.image&.versions&.transform_values(&:url) if field.supports_option_images?
        accu[option.key] = option_detail
      end
    end

    def build_scaled_input_multilocs(field)
      answer_multilocs = (1..field.maximum).index_with do |value|
        { title_multiloc: locales.index_with { |_locale| value.to_s } }
      end

      answer_multilocs.each_key do |value|
        labels = field.nth_linear_scale_multiloc(value).transform_values do |label|
          label.present? && field.supports_linear_scale_labels? ? "#{value} - #{label}" : value
        end

        answer_multilocs[value][:title_multiloc].merge! labels
      end

      answer_multilocs
    end

    def construct_select_answers(counts, field)
      answer_keys = generate_select_answer_keys(field)

      grouped_answers_hash = counts
        .each_with_object({}) do |(answer, count), accu|
        valid_answer = answer_keys.include?(answer) ? answer : nil

        accu[valid_answer] ||= { answer: valid_answer, count: 0 }
        accu[valid_answer][:count] += count
      end

      answer_keys.map do |key|
        grouped_answers_hash[key] || { answer: key, count: 0 }
      end
    end

    def generate_select_answer_keys(field)
      (field.supports_linear_scale? ? (1..field.maximum).to_a : field.ordered_transformed_options.map(&:key)) + [nil]
    end

    def matrix_linear_scale_statements(field)
      field_answers = CustomFieldAnswer.main_for(field).where(answerable_id: inputs(field))
      unanswered_count = field_seen_count(field) - answered_count(field)
      field.matrix_statements.pluck(:key, :title_multiloc).to_h do |statement_key, statement_title_multiloc|
        query_result = field_answers.group("value->'#{statement_key}'").count
        answers = (1..field.maximum).reverse_each.map do |answer|
          { answer: answer, count: query_result[answer] || 0 }
        end
        question_response_count = answers.sum { |a| a[:count] }
        answers.each do |answer|
          answer[:percentage] = question_response_count > 0 ? (answer[:count].to_f / question_response_count) : 0.0
        end
        answers += [{ answer: nil, count: (query_result[nil] || 0) + unanswered_count }]
        value = {
          question: statement_title_multiloc,
          questionResponseCount: question_response_count,
          answers:
        }
        [statement_key, value]
      end
    end

    def responses_to_geographic_input_type(field)
      responses = base_responses(field)
      response_count = responses.size
      core_field_attributes(field, response_count:).merge({
        mapConfigId: field&.map_config&.id, "#{field.input_type}Responses": responses
      })
    end

    # Get any associated text responses - where follow up question or other option is used
    def get_text_responses(field, additional_text_question_key: nil)
      field_key = additional_text_question_key || field.key
      CustomFieldAnswer.where(custom_field: field, key: field_key)
        .where(answerable_id: inputs(field))
        # Remove all sequences of one or more whitespace characters (including spaces, newlines, tabs),
        # then check the result is not empty. TRIM would not handle newlines correctly.
        .where("regexp_replace(value #>> '{}', '[[:space:]]+', '', 'g') != ''")
        .pluck(:value)
        .map { { answer: it.to_s } }
        .sort_by { |a| a[:answer] }
    end

    def find_question(question_field_id)
      question = fields.find { |f| f[:id] == question_field_id }
      raise 'Question not found' unless question

      question
    end

    def add_page_response_count_to_results(results)
      current_page_index = nil
      max_response_count = 0
      results.each_with_index do |result, index|
        if result[:inputType] == 'page'
          results[current_page_index][:questionResponseCount] = max_response_count unless current_page_index.nil?
          current_page_index = index
          max_response_count = 0
        elsif result[:questionResponseCount] > max_response_count
          max_response_count = result[:questionResponseCount]
        end
      end
      results[current_page_index][:questionResponseCount] = max_response_count unless current_page_index.nil?
      results
    end

    def add_question_numbers_to_results(results)
      @page_numbers = {} # Lookup that we can use later in logic.
      question_number = 0
      page_number = 0
      results.map do |result|
        if result[:inputType] == 'page'
          page_number += 1
          result[:questionNumber] = nil
          result[:pageNumber] = page_number
          @page_numbers[result[:customFieldId]] = page_number
        else
          question_number += 1
          result[:questionNumber] = question_number
          result[:pageNumber] = nil
        end
        result
      end
    end

    def add_averages(results)
      # By default 'this_period' is all time
      averages = AverageGenerator.new(phase, exclude_admins_and_moderators: @exclude_admins_and_moderators).field_averages

      # Merge the averages into the main results
      results.each do |result|
        field_average = averages[result[:customFieldId]]
        if field_average
          result[:averages] = {
            this_period: field_average
          }
        end
      end
    end

    def cleanup_results(results)
      # Remove the last page - needed for calculations, but not for display
      results.pop if results.last[:inputType] == 'page'
      results
    end
  end
end
