# frozen_string_literal: true

module DecidimImporter
  module Extractors
    # Decidim surveys component ──▶ Go Vocal native-survey form: a `CustomForm` bound to the survey
    # phase, plus a `CustomField` per question (and `CustomFieldOption`s for choice/ranking questions).
    #
    # The native-survey phase is created by {PhaseProjector} (registered under the component uid); this
    # extractor hangs the form off it. The form opens with a start `page` and closes with an end `page`
    # (mirroring `ParticipationMethod::NativeSurvey#default_fields`), questions in between.
    #
    # `matrix_single` questions become `matrix_linear_scale` fields; because the export omits the row
    # *text*, rows are imported as placeholders to relabel. Question types with no native-survey
    # equivalent (e.g. `matrix_multiple`) are skipped and logged rather than dropped silently.
    class SurveysExtractor < BaseExtractor
      QUESTION_TYPE_TO_INPUT_TYPE = {
        'short_answer' => 'text',
        'long_answer' => 'multiline_text',
        'single_option' => 'select',
        'multiple_option' => 'multiselect',
        'sorting' => 'ranking',
        'files' => 'file_upload',
        'title_and_description' => 'page',
        'matrix_single' => 'matrix_linear_scale'
      }.freeze
      OPTION_INPUT_TYPES = %w[select multiselect ranking].freeze
      # The option input types with an "other" option (the `supports_other_option?` ones).
      OTHER_OPTION_INPUT_TYPES = %w[select multiselect].freeze
      MATRIX_INPUT_TYPE = 'matrix_linear_scale'
      # Go Vocal linear/matrix scales support 2–11 scale points.
      LINEAR_SCALE_RANGE = (2..11)

      def run
        rows.filter_map { |row| build_survey(row) }
      end

      private

      def build_survey(component_row)
        component_uid = present_value(component_row['uid'])
        return nil if component_uid.nil?

        phase = ref_map.fetch(component_uid)
        return skip(component_uid, 'no survey phase') if phase.nil?

        form = Record.new('custom_form', {})
        form.reference('participation_context', phase)
        ref_map.register("#{component_uid}-form", form)

        build_fields(form, component_uid, SurveyParser.questions(component_row['specific_data']))
        form
      end

      # A leading start page, the supported questions, then a trailing end page — all ordered.
      def build_fields(form, component_uid, questions)
        ordering = 0
        register_page(form, "#{component_uid}-page-start", 'page1', ordering)
        ordering += 1
        questions.each do |question|
          ordering += 1 if register_question(form, component_uid, question, ordering)
        end
        register_page(form, "#{component_uid}-page-end", 'form_end', ordering, end_page: true)
      end

      def register_question(form, component_uid, question, ordering)
        input_type = QUESTION_TYPE_TO_INPUT_TYPE[present_value(question['question_type'])]
        unless input_type
          skip("#{component_uid}-q#{question['id']}",
            "unsupported question type: #{question['question_type']}")
          return false
        end

        return register_matrix_question(form, component_uid, question, ordering) if input_type == MATRIX_INPUT_TYPE

        field = Record.new('custom_field', question_attributes(input_type, question, ordering))
        field.reference('resource', form)
        ref_map.register("#{component_uid}-field-#{question['id']}", field)

        build_options(field, component_uid, question, input_type) if OPTION_INPUT_TYPES.include?(input_type)
        true
      end

      # Decidim `matrix_single` → `matrix_linear_scale`: answer options become the scale points (labels +
      # `maximum`), rows become matrix statements. The export omits the row *text* (only a
      # `matrix_rows_count`), so rows are created as placeholders for an admin to relabel.
      def register_matrix_question(form, component_uid, question, ordering)
        columns = Array(question['answer_options'])
        unless LINEAR_SCALE_RANGE.cover?(columns.size)
          skip("#{component_uid}-q#{question['id']}",
            "matrix scale of #{columns.size} outside #{LINEAR_SCALE_RANGE}")
          return false
        end

        field = Record.new('custom_field', matrix_attributes(question, columns, ordering))
        field.reference('resource', form)
        ref_map.register("#{component_uid}-field-#{question['id']}", field)

        build_matrix_statements(field, component_uid, question)
        true
      end

      def matrix_attributes(question, columns, ordering)
        attributes = question_attributes(MATRIX_INPUT_TYPE, question, ordering)
        attributes['maximum'] = columns.size
        columns.each_with_index do |column, index|
          attributes["linear_scale_label_#{index + 1}_multiloc"] = multiloc(column['body'])
        end
        attributes
      end

      def build_matrix_statements(field, component_uid, question)
        matrix_statements(question).each_with_index do |statement, index|
          record = Record.new('custom_field_matrix_statement', statement.merge('ordering' => index))
          record.reference('custom_field', field)
          ref_map.register("#{component_uid}-statement-#{question['id']}-#{index + 1}", record)
        end
      end

      # One statement per matrix row. Newer exports carry the rows (id + label), keyed by row reference so
      # {Extractors::SurveyResponsesExtractor} can address them; older exports carried only a count, so
      # rows are placeholders (bracketed index) for an admin to relabel.
      def matrix_statements(question)
        rows = Array(question['matrix_rows']).sort_by { |row| row['position'].to_i }
        return rows.map { |row| { 'key' => SurveyKeys.statement_key(row['id']), 'title_multiloc' => multiloc(row['body']) } } if rows.any?

        locales = matrix_statement_locales(question)
        count = [present_value(question['matrix_rows_count']).to_i, 1].max
        Array.new(count) { |i| { 'key' => "statement_#{i + 1}", 'title_multiloc' => locales.index_with { "[#{i + 1}]" } } }
      end

      def matrix_statement_locales(question)
        locales = multiloc(question['body']).keys
        locales.empty? ? [primary_locale] : locales
      end

      def question_attributes(input_type, question, ordering)
        attributes = {
          'key' => SurveyKeys.field_key(question['id']),
          'input_type' => input_type,
          'title_multiloc' => multiloc(question['body']),
          'description_multiloc' => multiloc(question['description']),
          'required' => truthy?(question['mandatory']),
          'ordering' => ordering,
          'enabled' => true
        }
        attributes['page_layout'] = 'default' if input_type == 'page'
        attributes
      end

      def register_page(form, ref_key, key, ordering, end_page: false)
        attributes = {
          'key' => key, 'input_type' => 'page', 'page_layout' => 'default',
          'title_multiloc' => {}, 'description_multiloc' => {}, 'ordering' => ordering, 'enabled' => true
        }
        attributes['include_in_printed_form'] = false if end_page
        page = Record.new('custom_field', attributes)
        page.reference('resource', form)
        ref_map.register(ref_key, page)
      end

      # A free-text answer option becomes the field's "other" option, placed last as the Go Vocal form
      # builder keeps it. A ranking has no "other" option, so its free-text options stay plain.
      def build_options(field, component_uid, question, input_type)
        options = Array(question['answer_options'])
        other = SurveyKeys.other_option(question) if OTHER_OPTION_INPUT_TYPES.include?(input_type)
        note_extra_free_text_options(component_uid, question, options) if other
        options = options.reject { |option| option.equal?(other) } << other if other
        options.each_with_index do |option, index|
          record = Record.new('custom_field_option', option_attributes(option, index, other: option.equal?(other)))
          record.reference('custom_field', field)
          ref_map.register("#{component_uid}-option-#{option['id']}", record)
        end
      end

      def option_attributes(option, index, other:)
        attributes = {
          'key' => other ? SurveyKeys::OTHER_OPTION_KEY : SurveyKeys.option_key(option['id']),
          'title_multiloc' => multiloc(option['body']),
          'ordering' => index
        }
        attributes['other'] = true if other
        attributes
      end

      def note_extra_free_text_options(component_uid, question, options)
        extra = options.count { |option| truthy?(option['free_text']) } - 1
        return unless extra.positive?

        adjust("#{component_uid}-q#{question['id']}",
          "#{extra} more free-text options imported as plain options (one \"other\" option per question)")
      end
    end
  end
end
