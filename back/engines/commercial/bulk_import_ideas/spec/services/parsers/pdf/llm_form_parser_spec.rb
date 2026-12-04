# frozen_string_literal: true

require 'rails_helper'

RSpec.describe BulkImportIdeas::Parsers::Pdf::LLMFormParser do
  subject(:parser) { described_class.new(phase, 'en') }

  let(:phase) { create(:native_survey_phase, with_permissions: true) }

  describe '#parse_idea' do
    let(:custom_form) { create(:custom_form, participation_context: phase) }
    let!(:page_field) { create(:custom_field_page, resource: custom_form, title_multiloc: { 'en' => 'First page' }) }
    let!(:text_field) { create(:custom_field_text, resource: custom_form, key: 'postcode', title_multiloc: { 'en' => 'Please tell us your postcode' }) }
    let!(:multiline_field) { create(:custom_field_multiline_text, resource: custom_form, key: 'what_you_love', title_multiloc: { 'en' => 'What do you love about the neighbourhood?' }) }

    it 'returns the correct form data with key-based fields' do
      allow_any_instance_of(described_class)
        .to receive(:parse)
        .and_return({
          'question_1' => 'SE17 1AA',
          'question_2' => 'THE PLACE IS GOOD FOR TENANTS'
        })

      result = parser.parse_idea('none/needed/as/it/is/mocked', 2)

      expect(result).to eq(
        {
          pdf_pages: [1, 2],
          fields: {
            'postcode' => 'SE17 1AA',
            'what_you_love' => 'THE PLACE IS GOOD FOR TENANTS'
          }
        }
      )
    end

    it 'filters out _NOT_FOUND_ answers' do
      allow_any_instance_of(described_class)
        .to receive(:parse)
        .and_return({
          'question_1' => 'SE17 1AA',
          'question_2' => '_NOT_FOUND_'
        })

      result = parser.parse_idea('none/needed/as/it/is/mocked', 1)

      expect(result[:fields]).to eq({ 'postcode' => 'SE17 1AA' })
    end

    it 'handles nil parse response gracefully' do
      allow_any_instance_of(described_class)
        .to receive(:parse)
        .and_return(nil)

      result = parser.parse_idea('none/needed/as/it/is/mocked', 1)

      expect(result).to eq({ pdf_pages: [1], fields: {} })
    end
  end

  describe 'structured output fallback' do
    let(:custom_form) { create(:custom_form, participation_context: phase) }
    let!(:page_field) { create(:custom_field_page, resource: custom_form, title_multiloc: { 'en' => 'First page' }) }
    let!(:text_field) { create(:custom_field_text, resource: custom_form, key: 'postcode', title_multiloc: { 'en' => 'Postcode' }) }

    let(:llm_selector) { instance_double(LLMSelector) }
    let(:llm_instance) { instance_double(Analysis::LLM::ClaudeSonnet46) }
    let(:json_response) { '{"question_1": "SE17 1AA"}' }

    before do
      allow(LLMSelector).to receive(:new).and_return(llm_selector)
      allow(llm_selector).to receive(:llm_class_for_use_case).and_return(Analysis::LLM::ClaudeSonnet46)
      allow(Analysis::LLM::ClaudeSonnet46).to receive(:new).and_return(llm_instance)
    end

    it 'retries without response_schema when grammar too large error occurs' do
      call_count = 0
      allow(llm_instance).to receive(:chat) do |_message, **kwargs|
        call_count += 1
        if kwargs[:response_schema]
          raise RubyLLM::BadRequestError.new(nil, 'The compiled grammar is too large')
        end

        json_response
      end

      result = parser.parse_idea('mock_uploader', 1)

      expect(call_count).to eq(2)
      expect(result[:fields]).to eq({ 'postcode' => 'SE17 1AA' })
    end

    context 'when the provider rejects the schema' do
      using RSpec::Parameterized::TableSyntax

      where(:error_message) do
        [
          [<<~MESSAGE.squish],
            The model returned the following errors: compilation exceeded limits: Schema is too complex
            for compilation. Try reducing the number of tools or simplifying tool schemas.
          MESSAGE
          ['schema is too complex'],
          ['The grammar is too large'],
          ['Grammar  is too large']
        ]
      end

      with_them do
        it 'still returns the answers' do
          allow(llm_instance).to receive(:chat) do |_message, **kwargs|
            raise RubyLLM::BadRequestError.new(nil, error_message) if kwargs[:response_schema]

            json_response
          end

          result = parser.parse_idea('mock_uploader', 1)

          expect(result[:fields]).to eq({ 'postcode' => 'SE17 1AA' })
        end
      end
    end

    it 'reports a parsing timeout when the signature expires during the retry' do
      allow(Files::File).to receive(:new).and_return(instance_double(Files::File))
      allow(llm_instance).to receive(:chat) do |_message, **kwargs|
        raise RubyLLM::BadRequestError.new(nil, 'Schema is too complex') if kwargs[:response_schema]

        raise RubyLLM::ForbiddenError.new(nil, 'Signature expired')
      end
      uploader = instance_double(BulkImportIdeas::IdeaImportFileUploader, url: 'https://example.com/scan.pdf')

      expect { parser.parse_idea(uploader, 1) }.to raise_error(
        an_instance_of(BulkImportIdeas::Error).and(having_attributes(key: 'bulk_import_pdf_parsing_timeout'))
      )
    end

    it 're-raises a BadRequestError that is not a schema rejection' do
      allow(llm_instance).to receive(:chat)
        .and_raise(RubyLLM::BadRequestError.new(nil, 'invalid request'))

      expect { parser.parse_idea('mock_uploader', 1) }.to raise_error(RubyLLM::BadRequestError, 'invalid request')
    end

    context 'when the LLM answers with the response schema' do
      let!(:number_field) { create(:custom_field_number, resource: custom_form, key: 'age') }
      let!(:blank_number_field) { create(:custom_field_number, resource: custom_form, key: 'children') }
      let!(:scale_field) { create(:custom_field_linear_scale, resource: custom_form, key: 'pool') }
      let!(:blank_scale_field) { create(:custom_field_linear_scale, resource: custom_form, key: 'park') }
      let!(:checkbox_field) { create(:custom_field_checkbox, resource: custom_form, key: 'agree') }
      let!(:missing_checkbox_field) { create(:custom_field_checkbox, resource: custom_form, key: 'subscribe') }
      let!(:matrix_field) { create(:custom_field_matrix_linear_scale, resource: custom_form, key: 'agreement') }
      let!(:multiselect_field) { create(:custom_field_multiselect, :with_options, resource: custom_form, key: 'languages') }
      let(:schema_response) do
        {
          'question_1' => '',
          'question_2' => 42,
          'question_3' => -1,
          'question_4' => '3',
          'question_5' => '',
          'question_6' => 'checked',
          'question_7' => '_NOT_FOUND_',
          'question_8' => { 'question_8.1' => 2, 'question_8.2' => 0 },
          'question_9' => ['English']
        }
      end

      it 'maps the answered questions from a single call' do
        allow(llm_instance).to receive(:chat).and_return(schema_response)

        result = parser.parse_idea('mock_uploader', 1)

        expect(result[:fields]).to eq(
          {
            'age' => 42,
            'pool' => '3',
            'agree' => 'checked',
            'agreement' => { 'send_more_animals_to_space' => 2 },
            'languages' => ['English']
          }
        )
        expect(llm_instance).to have_received(:chat).with(anything, response_schema: kind_of(Hash)).once
      end
    end

    context 'when the LLM returns a string response' do
      before do
        allow(llm_instance).to receive(:chat) do |_message, **kwargs|
          raise RubyLLM::BadRequestError.new(nil, 'The compiled grammar is too large') if kwargs[:response_schema]

          json_response
        end
      end

      context 'with text surrounding the JSON object' do
        let(:json_response) { "Here is the extracted data:\n{\"question_1\": \"SE17 1AA\"}\nLet me know if you need more." }

        it 'extracts and parses the JSON object' do
          result = parser.parse_idea('mock_uploader', 1)

          expect(result[:fields]).to eq({ 'postcode' => 'SE17 1AA' })
        end
      end

      context 'with unescaped newlines inside string values' do
        let(:json_response) { "{\n  \"question_1\":   \"SE17\n1AA\"\n}" }

        it 'squishes whitespace so the JSON can be parsed' do
          result = parser.parse_idea('mock_uploader', 1)

          expect(result[:fields]).to eq({ 'postcode' => 'SE17 1AA' })
        end
      end

      context 'with malformed JSON that squishing cannot repair' do
        let(:json_response) { '{"question_1": "SE17 1AA", "question_2": }' }

        it 'reports the error and returns no fields instead of raising' do
          expect(ErrorReporter).to receive(:report_msg).with(/malformed JSON/)

          result = parser.parse_idea('mock_uploader', 1)

          expect(result).to eq({ pdf_pages: [1], fields: {} })
        end
      end

      context 'with an answer to a text question' do
        using RSpec::Parameterized::TableSyntax

        let(:json_response) { { 'question_1' => answer }.to_json }

        where(:answer, :expected) do
          'SE17 1AA'                | { 'postcode' => 'SE17 1AA' }
          17                        | { 'postcode' => 17 }
          3.5                       | { 'postcode' => 3.5 }
          %w[SE17 1AA]             | { 'postcode' => "SE17\n1AA" }
          %w[SE17 _NOT_FOUND_]     | { 'postcode' => 'SE17' }
          ['_NOT_FOUND_']           | {}
          []                        | {}
          ['SE17', 1]               | {}
          [['SE17']]                | {}
          { en: 'SE17 1AA' }        | {}
          true                      | {}
          false                     | {}
        end

        with_them do
          it 'keeps it only as text, a number or lines of text' do
            result = parser.parse_idea('mock_uploader', 1)

            expect(result[:fields]).to eq(expected)
          end
        end
      end

      context 'with answers to selection and ranking questions' do
        let!(:select_field) { create(:custom_field_select, :with_options, resource: custom_form, key: 'council') }
        let!(:multiselect_field) { create(:custom_field_multiselect, :with_options, resource: custom_form, key: 'languages') }
        let!(:ranking_field) { create(:custom_field_ranking, :with_options, resource: custom_form, key: 'transport') }
        let(:json_response) { answers.to_json }

        context 'when options are chosen' do
          let(:answers) do
            {
              'question_2' => ['Youth council'],
              'question_3' => %w[English French],
              'question_4' => ['By bike', 'By train']
            }
          end

          it 'keeps the lists unchanged' do
            result = parser.parse_idea('mock_uploader', 1)

            expect(result[:fields]).to eq(
              {
                'council' => ['Youth council'],
                'languages' => %w[English French],
                'transport' => ['By bike', 'By train']
              }
            )
          end
        end

        context 'when nothing is chosen' do
          let(:answers) { { 'question_2' => [], 'question_3' => [], 'question_4' => [] } }

          it 'returns no answers' do
            result = parser.parse_idea('mock_uploader', 1)

            expect(result[:fields]).to eq({})
          end
        end
      end

      context 'with an answer to a checkbox question' do
        using RSpec::Parameterized::TableSyntax

        let!(:checkbox_field) { create(:custom_field_checkbox, resource: custom_form, key: 'agree') }
        let(:json_response) { { 'question_2' => answer }.to_json }

        where(:answer, :expected) do
          'checked'   | { 'agree' => 'checked' }
          'Checked'   | { 'agree' => 'checked' }
          'x'         | { 'agree' => 'checked' }
          'X'         | { 'agree' => 'checked' }
          'true'      | { 'agree' => 'checked' }
          'yes'       | { 'agree' => 'checked' }
          ' checked ' | { 'agree' => 'checked' }
          'Oui'       | { 'agree' => 'checked' }
          'ja'        | { 'agree' => 'checked' }
          true        | { 'agree' => 'checked' }
          1           | { 'agree' => 'checked' }
          ''          | {}
          'unchecked' | {}
          'No'        | {}
          'false'     | {}
          false       | {}
          0           | {}
          ['checked'] | {}
          # rubocop:disable Lint/BinaryOperatorWithIdenticalOperands
          {}          | {}
          # rubocop:enable Lint/BinaryOperatorWithIdenticalOperands
        end

        with_them do
          it 'keeps it only when the box is ticked' do
            result = parser.parse_idea('mock_uploader', 1)

            expect(result[:fields]).to eq(expected)
          end
        end
      end

      context 'with an answer to a number question' do
        using RSpec::Parameterized::TableSyntax

        let!(:number_field) { create(:custom_field_number, resource: custom_form, key: 'age') }
        let(:json_response) { { 'question_2' => answer }.to_json }

        where(:answer, :expected) do
          3            | { 'age' => 3 }
          '3'          | { 'age' => '3' }
          0            | { 'age' => 0 }
          3.5          | { 'age' => 3.5 }
          '42 years'   | { 'age' => '42' }
          '€50'        | { 'age' => '50' }
          '1 000'      | { 'age' => '1000' }
          -1           | {}
          '-1'         | {}
          'N/A'        | {}
          ''           | {}
          true         | {}
          [3]          | {}
          { age: 3 }   | {}
        end

        with_them do
          it 'keeps it only when it is a number' do
            result = parser.parse_idea('mock_uploader', 1)

            expect(result[:fields]).to eq(expected)
          end
        end
      end

      context 'with an answer to a linear scale question' do
        using RSpec::Parameterized::TableSyntax

        let!(:scale_field) { create(:custom_field_linear_scale, resource: custom_form, key: 'pool', maximum: 5) }
        let(:json_response) { { 'question_2' => answer }.to_json }

        where(:answer, :expected) do
          3     | { 'pool' => 3 }
          '3'   | { 'pool' => '3' }
          '5'   | { 'pool' => '5' }
          '4 - Agree' | { 'pool' => '4' }
          0     | {}
          6     | {}
          '6'   | {}
          '6 - Strongly agree' | {}
          3.5   | {}
          '-1'  | {}
          'N/A' | {}
          [3]   | {}
        end

        with_them do
          it 'keeps it only when it is a point on the scale' do
            result = parser.parse_idea('mock_uploader', 1)

            expect(result[:fields]).to eq(expected)
          end
        end
      end

      context 'with answers to a matrix question' do
        using RSpec::Parameterized::TableSyntax

        let!(:matrix_field) { create(:custom_field_matrix_linear_scale, resource: custom_form, key: 'agreement') }
        let(:json_response) { { 'question_2' => { 'question_2.1' => answer, 'question_2.2' => 4 } }.to_json }

        where(:answer, :expected) do
          2             | { 'send_more_animals_to_space' => 2, 'ride_bicycles_more_often' => 4 }
          '2'           | { 'send_more_animals_to_space' => 2, 'ride_bicycles_more_often' => 4 }
          0             | { 'ride_bicycles_more_often' => 4 }
          -1            | { 'ride_bicycles_more_often' => 4 }
          6             | { 'ride_bicycles_more_often' => 4 }
          '_NOT_FOUND_' | { 'ride_bicycles_more_often' => 4 }
          'N/A'         | { 'ride_bicycles_more_often' => 4 }
          [2]           | { 'ride_bicycles_more_often' => 4 }
        end

        with_them do
          it 'keeps only the columns of the matrix, as integers' do
            result = parser.parse_idea('mock_uploader', 1)

            expect(result[:fields]).to eq({ 'agreement' => expected })
          end
        end
      end

      context 'with personal data' do
        subject(:parser) { described_class.new(phase, 'en', personal_data_enabled: true) }

        let(:permission_label) { I18n.t('form_builder.pdf_export.permission', locale: 'en') }
        let(:email_label) { I18n.t('form_builder.pdf_export.email_address', locale: 'en') }

        context 'with an answer to the consent box' do
          using RSpec::Parameterized::TableSyntax

          let(:json_response) { { consent: answer }.to_json }

          where(:answer, :consented) do
            'checked'     | true
            # rubocop:disable Lint/BinaryOperatorWithIdenticalOperands
            true          | true
            # rubocop:enable Lint/BinaryOperatorWithIdenticalOperands
            'Checked'     | true
            ' x '         | true
            'oui'         | true
            1             | true
            ''            | false
            'unchecked'   | false
            'No'          | false
            'false'       | false
            # rubocop:disable Lint/BinaryOperatorWithIdenticalOperands
            false         | false
            # rubocop:enable Lint/BinaryOperatorWithIdenticalOperands
            ['checked']   | false
            '_NOT_FOUND_' | false
          end

          with_them do
            it 'gives consent only when the box is ticked' do
              result = parser.parse_idea('mock_uploader', 1)

              expect(result[:fields]).to eq(consented ? { permission_label => 'checked' } : {})
            end
          end
        end

        context 'with an email address' do
          let(:json_response) { '{"email": "jo@example.com"}' }

          it 'keeps it' do
            result = parser.parse_idea('mock_uploader', 1)

            expect(result[:fields]).to eq({ email_label => 'jo@example.com' })
          end
        end

        context 'with personal details that are not text' do
          let(:json_response) { '{"first_name": 1, "last_name": ["Smith"], "email": {"address": "jo@example.com"}}' }

          it 'ignores them' do
            result = parser.parse_idea('mock_uploader', 1)

            expect(result[:fields]).to eq({})
          end
        end
      end

      context 'without a JSON object' do
        let(:json_response) { 'No answers could be found.' }

        it 'returns no fields' do
          result = parser.parse_idea('mock_uploader', 1)

          expect(result).to eq({ pdf_pages: [1], fields: {} })
        end
      end
    end
  end
end
