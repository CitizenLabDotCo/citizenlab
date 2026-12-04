# frozen_string_literal: true

module BulkImportIdeas::Parsers::Pdf
  class LLMFormParser
    # The provider words its limits on compiling a response schema in more than one way
    SCHEMA_REJECTED_PATTERN = /grammar\s+is\s+too\s+large|schema\s+is\s+too\s+complex/i
    NUMBER_PATTERN = /-?\d+(\.\d+)?/
    # Without a schema the model may answer in the form's language. These cover
    # English plus our most common other languages: French, Dutch, German and Danish.
    CHECKED_ANSWERS = %w[checked x true yes oui ja].freeze

    def initialize(phase, locale, personal_data_enabled: false, printable_fields: nil)
      @phase = phase
      @locale = locale
      @personal_data_enabled = personal_data_enabled
      @printable_fields = printable_fields
    end

    # Return in format compatible with idea_to_idea_row
    def parse_idea(file_uploader, page_count)
      parsed_response = parse(file_uploader)

      {
        pdf_pages: (1..page_count).to_a,
        fields: map_response_to_fields(parsed_response)
      }
    end

    def parser_name
      llm.name
    end

    private

    def parse(file_uploader)
      pdf_file = Files::File.new(
        name: 'scan.pdf',
        mime_type: 'application/pdf',
        content: file_uploader
      )

      message = Analysis::LLM::Message.new(prompt, pdf_file)

      begin
        response = chat_with_schema_fallback(message)
      rescue RubyLLM::ForbiddenError => e
        raise unless e.message.include?('Signature expired')

        raise BulkImportIdeas::Error.new 'bulk_import_pdf_parsing_timeout', value: file_uploader.url
      end
      parse_response(response)
    end

    def chat_with_schema_fallback(message)
      llm.chat(message, response_schema: schema_builder.output_schema)
    rescue RubyLLM::BadRequestError => e
      raise unless e.message.match?(SCHEMA_REJECTED_PATTERN)

      llm.chat(message)
    end

    # RubyLLM auto-parses JSON when a schema is set, so response may be a Hash or a String.
    def parse_response(response)
      return nil if response.blank?
      return response if response.is_a?(Hash)

      parsed = response.match(/\{.+\}/m)&.try(:[], 0)
      return nil if parsed.blank?

      JSON.parse(parsed.squish)
    rescue JSON::ParserError => e
      ErrorReporter.report_msg("LLM form parser returned malformed JSON: #{e.message}")
      nil
    end

    def map_response_to_fields(response)
      return {} if response.blank?

      mapping = schema_builder.key_mapping
      result = {}

      response.each do |schema_key, answer|
        field_info = mapping[schema_key]
        next unless field_info

        case field_info[:type]
        when :personal_data
          next if not_found?(answer)

          answer = personal_data_answer(answer, field_info[:personal_field])
          result[field_info[:label]] = answer if answer.present?
        when :field
          next if not_found?(answer)

          answer = field_answer(answer, field_info)
          result[field_info[:field_key]] = answer if answer.present?
        when :matrix
          matrix_answer = build_matrix_answer(answer, field_info)
          result[field_info[:field_key]] = matrix_answer if matrix_answer.present?
        end
      end

      result
    end

    # A retry has no response schema, so the model can answer with any JSON value
    def personal_data_answer(answer, personal_field)
      # The import reads any consent value as a yes, so only a ticked box can pass
      if personal_field == :consent
        checkbox_answer(answer)
      elsif answer.is_a?(String)
        answer
      end
    end

    def field_answer(answer, field_info)
      return checkbox_answer(answer) if field_info[:checkbox]
      return numeric_answer(answer, field_info[:maximum]) if field_info[:number]
      return text_answer(answer) if field_info[:text]

      answer unless [true, false].include?(answer)
    end

    # The import turns the answer into a string, so a list of lines is joined here
    def text_answer(answer)
      case answer
      when String, Numeric
        answer
      when Array
        answer.without(FormSyncSchemaBuilder::NOT_FOUND).join("\n") if answer.all?(String)
      end
    end

    def checkbox_answer(answer)
      'checked' if answer == 1 || CHECKED_ANSWERS.include?(answer.to_s.strip.downcase)
    end

    # A scale has a maximum, and only takes the whole numbers up to it.
    # Without a schema the model may copy text around the number ("42 years"),
    # so only the number is kept.
    def numeric_answer(answer, maximum)
      return unless answer.is_a?(String) || answer.is_a?(Numeric)

      text = answer.to_s.gsub(/(?<=\d) (?=\d{3}\b)/, '')[NUMBER_PATTERN] # "1 000" is one number
      return unless text

      number = text.to_f
      return if number == -1 # How the schema says "unanswered"
      return if maximum && (1..maximum).to_a.exclude?(number)

      answer.is_a?(Numeric) ? answer : text
    end

    def build_matrix_answer(answer, field_info)
      return {} unless answer.is_a?(Hash)

      result = {}
      field_info[:statements].each do |sub_key, statement_key|
        column = numeric_answer(answer[sub_key], field_info[:maximum])
        result[statement_key] = column.to_i if column
      end
      result
    end

    def not_found?(value)
      return true if value == FormSyncSchemaBuilder::NOT_FOUND
      return true if value.is_a?(Integer) && value == -1

      false
    end

    def prompt
      ::Analysis::LLM::Prompt.new.fetch('form_sync',
        locale: @locale,
        output_schema_json: JSON.pretty_generate(schema_builder.output_schema))
    end

    def schema_builder
      @schema_builder ||= FormSyncSchemaBuilder.new(@phase, @locale, personal_data_enabled: @personal_data_enabled, printable_fields: @printable_fields)
    end

    def llm
      @llm ||= LLMSelector.new.llm_class_for_use_case('form_sync').new
    end
  end
end
