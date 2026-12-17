# frozen_string_literal: true

module DecidimImporter
  module Extractors
    # Decidim survey answers (`02---answers.csv`) ──▶ Go Vocal native-survey responses: one `Idea` per
    # answer row, bound to the survey phase via both `creation_phase` *and* an `ideas_phase` join — the
    # latter is what `Phase#ideas` reads, so without it the survey results show nothing. Answers become
    # custom field answers; dates come from the answer row (not the import date).
    #
    # The CSV has `author`, `created_at`, then one column per question headed by the question uid. Each
    # cell is encoded by question type:
    #   * short/long answer → the plain string;
    #   * single/multiple option, sorting → a JSON array of `{ answer_option, position, custom_body }`;
    #   * matrix → a JSON array of `{ <row uid> => [{ answer_option, … }] }`;
    #   * files → a JSON array of file URLs.
    # Keys are reproduced from the same {SurveyKeys} the form was built with, so values address the fields
    # {Extractors::SurveysExtractor} created. Runs after the surveys and users extractors.
    class SurveyResponsesExtractor < BaseExtractor
      include IdeaAssociations

      COLUMNS = { author: 'author', created_at: 'created_at',
                  process: 'decidim_participatory_process', component: 'decidim_component' }.freeze

      def initialize(*, survey_components: [], **)
        super(*, **)
        @survey_components = survey_components
      end

      def run
        rows.each_with_index.filter_map { |row, index| build_response(row, index) }
      end

      private

      def build_response(row, index)
        component_uid = present_value(row[COLUMNS[:component]])
        phase = ref_map.fetch(component_uid)
        project = ref_map.fetch(present_value(row[COLUMNS[:process]]))
        questions = questions_by_component[component_uid]
        if phase.nil? || project.nil? || questions.nil?
          return skip("#{component_uid}-response-#{index}", 'no phase/project/form for response')
        end

        response_uid = "#{component_uid}-response-#{index}"
        idea = Record.new('idea', idea_attributes(row))
        idea.reference('project', project)
        idea.reference('creation_phase', phase)
        author = author_for(row)
        idea.reference('author', author) if author
        ref_map.register(response_uid, idea)
        register_ideas_phase(response_uid, idea, phase)
        register_idea_import(response_uid, idea)
        register_answers(questions, row, idea, response_uid, component_uid)
        idea
      end

      def idea_attributes(row)
        created = timestamp(row[COLUMNS[:created_at]])
        { 'publication_status' => 'published', 'created_at' => created, 'published_at' => created,
          'submitted_at' => created }
      end

      # The response's author is the imported user matching the `author` uid; left nil (never anonymous)
      # when the uid is blank or its user wasn't imported (e.g. a filtered spam/unconfirmed account).
      def author_for(row)
        uid = present_value(row[COLUMNS[:author]])
        return nil if uid.nil?

        record = ref_map.fetch(uid)
        record if record&.model_name == 'user'
      end

      # Each question's cell encoded into `{ field_key => value }` pairs (the `_other` companion
      # included) becomes the response's answers to the question's field. The question id is stringified
      # for the lookup (older exports carry numeric ids that parse as integers).
      def register_answers(questions, row, idea, response_uid, component_uid)
        questions.each_with_index do |question, q_index|
          field = ref_map.fetch("#{component_uid}-field-#{question['id']}")
          encode_answer(question, row[question['id'].to_s], idea, "#{response_uid}-q#{q_index}").each do |key, value|
            register_answer(idea, key, value, custom_field: field)
          end
        end
      end

      def encode_answer(question, raw, idea, file_uid)
        key = SurveyKeys.field_key(question['id'])
        case question['question_type']
        when 'short_answer', 'long_answer' then encode_text(key, raw)
        when 'single_option' then encode_choice(key, question, parse_choices(raw), multiple: false)
        when 'multiple_option' then encode_choice(key, question, parse_choices(raw), multiple: true)
        when 'sorting' then encode_ranking(key, parse_choices(raw))
        when 'matrix_single' then encode_matrix(key, question, raw)
        when 'files' then encode_files(key, raw, idea, file_uid)
        else {}
        end
      end

      def encode_text(key, raw)
        text = present_value(raw)
        text ? { key => text } : {}
      end

      # A single option key (single choice) or an array of them (multiple choice), plus the free-text
      # `custom_body` of the "other" choice as the field's `_other` companion value. Go Vocal keeps that
      # value only next to the `other` option, so a text typed with any other option is left out.
      def encode_choice(key, question, choices, multiple:)
        return {} if choices.empty?

        option_keys = choices.filter_map do |choice|
          choice['answer_option'] && SurveyKeys.choice_option_key(question, choice['answer_option'])
        end
        values = {}
        values[key] = multiple ? option_keys : option_keys.first unless option_keys.empty?
        other = other_text(question, choices)
        values["#{key}_other"] = other if other
        values
      end

      def other_text(question, choices)
        choice = choices.find do |c|
          c['answer_option'] && SurveyKeys.choice_option_key(question, c['answer_option']) == SurveyKeys::OTHER_OPTION_KEY
        end
        present_value(choice&.dig('custom_body'))
      end

      # Ranking: option keys ordered by the answer's `position`.
      def encode_ranking(key, choices)
        ordered = choices.sort_by { |choice| choice['position'].to_i }
          .filter_map { |choice| choice['answer_option'] && SurveyKeys.option_key(choice['answer_option']) }
        ordered.empty? ? {} : { key => ordered }
      end

      # Matrix: `{ statement_key => scale_point }`, the scale point being the 1-based position of the
      # chosen answer option among the question's options (as the matrix field maps them to scale labels).
      def encode_matrix(key, question, raw)
        scale = scale_points(question)
        value = {}
        Array(Parsing.parse_json(raw)).each do |row_hash|
          next unless row_hash.is_a?(Hash)

          row_hash.each do |row_uid, choices|
            option = Array(choices).first
            point = option && scale[option['answer_option']]
            value[SurveyKeys.statement_key(row_uid)] = point if point
          end
        end
        value.empty? ? {} : { key => value }
      end

      def scale_points(question)
        Array(question['answer_options']).each_with_index.to_h { |option, index| [option['id'], index + 1] }
      end

      # File answers become Go Vocal `file_upload` records attached to the response, fetched at apply
      # time, referenced from the field value by `{ id, name }`. `file_upload` holds a single file, so
      # only the first URL is kept (the rest are logged).
      def encode_files(key, raw, idea, file_uid)
        urls = Array(Parsing.parse_json(raw)).filter_map { |url| present_value(url) }
        return {} if urls.empty?

        skip(file_uid, "kept 1 of #{urls.size} uploaded files") if urls.size > 1
        name = filename_from_url(urls.first)
        file = Record.new('file_upload', {
          'id' => SecureRandom.uuid, 'name' => name, 'ordering' => 0, 'remote_file_url' => urls.first
        })
        file.reference('idea', idea)
        ref_map.register("#{file_uid}-file", file)
        { key => { 'id' => file.attributes['id'], 'name' => name } }
      end

      # The original filename, read from the URL's `content-disposition` (the path itself is an opaque
      # storage token). Falls back to a generic name so the record's required `name` is always present.
      def filename_from_url(url)
        decoded = CGI.unescape(url.to_s)
        name = decoded[/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i, 1]
        present_value(name&.split('/')&.last) || 'attachment'
      end

      def parse_choices(raw)
        Array(Parsing.parse_json(raw)).select { |choice| choice.is_a?(Hash) }
      end

      # Questions indexed by uid per survey component, parsed once from each component's specific_data.
      def questions_by_component
        @questions_by_component ||= @survey_components.each_with_object({}) do |component_row, acc|
          uid = present_value(component_row['uid'])
          acc[uid] = SurveyParser.questions(component_row['specific_data']) if uid
        end
      end
    end
  end
end
