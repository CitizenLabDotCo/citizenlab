# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Idea Custom Fields' do
  explanation 'Survey logic saved through the form builder: the jumps and next page of each page.'
  before { header 'Content-Type', 'application/json' }

  patch 'web_api/v1/phases/:phase_id/custom_fields/update_all' do
    parameter :custom_fields, type: :array
    with_options scope: 'custom_fields[]' do
      parameter :id, 'The ID of an existing custom field to update.', required: false
      parameter :logic, 'The logic of a page: its jumps and next page.'
    end

    let(:phase) { create(:native_survey_phase) }
    let(:phase_id) { phase.id }
    let(:custom_form) { create(:custom_form, participation_context: phase) }
    let!(:page1) { create(:custom_field_page, resource: custom_form, key: 'page1') }
    let!(:select_field) do
      create(:custom_field_select, resource: custom_form, key: 'select_field', required: false).tap do |field|
        create(:custom_field_option, custom_field: field, key: 'cat')
        create(:custom_field_option, custom_field: field, key: 'dog')
      end
    end
    let!(:page2) { create(:custom_field_page, resource: custom_form, key: 'page2') }
    let!(:scale_field) { create(:custom_field_linear_scale, resource: custom_form, key: 'scale_field', maximum: 5) }
    let!(:page3) { create(:custom_field_page, resource: custom_form, key: 'page3') }
    let!(:form_end) { create(:custom_field_form_end_page, resource: custom_form) }

    let(:cat) { select_field.options.find_by(key: 'cat') }
    let(:dog) { select_field.options.find_by(key: 'dog') }

    before { admin_header_token }

    def field_params(field, **attributes)
      params = {
        id: field.id,
        input_type: field.input_type,
        title_multiloc: field.title_multiloc,
        required: field.required,
        enabled: field.enabled
      }
      params[:key] = field.key if field.form_end_page?
      params[:page_layout] = 'default' if field.page?
      params[:maximum] = field.maximum if field.maximum
      params.merge(attributes)
    end

    def form_params(overrides = {})
      fields = [page1, select_field, page2, scale_field, page3, form_end]
      { custom_fields: fields.map { |field| field_params(field, **overrides.fetch(field, {})) } }
    end

    def response_logic(field)
      response_data.find { |data| data[:id] == field.id }.dig(:attributes, :logic).deep_stringify_keys
    end

    def logic_errors
      json_response_body[:errors].transform_values { |errors| errors[:logic] }.compact
    end

    def stored_values(page)
      page.reload.logic.fetch('jumps', []).flat_map { |jump| jump['when']['all'].sole['value'] }
    end

    example 'Stores the jumps on the options, any other answer and no answer of an optional select' do
      jumps = [
        jump(select_field, :none_of, [cat.id], goto: 'end'),
        jump(select_field, :absent, goto: page2),
        jump(select_field, :one_of, [cat.id], goto: page3)
      ]
      do_request form_params(page1 => { logic: { jumps: } })

      assert_status 200
      expect(response_logic(page1)).to eq({ 'jumps' => jumps })
      expect(page1.reload.logic).to eq({ 'jumps' => jumps })
      expect(response_logic(select_field)).to eq({})
    end

    example 'Stores a jump to the end page as a jump to the end', document: false do
      do_request form_params(page1 => { logic: { jumps: [jump(select_field, :one_of, [cat.id], goto: form_end)], next: form_end.id } })

      assert_status 200
      expect(page1.reload.logic).to eq({ 'jumps' => [jump(select_field, :one_of, [cat.id], goto: 'end')], 'next' => 'end' })
    end

    example 'Keeps the no-answer jump of a required select', document: false do
      jumps = [jump(select_field, :one_of, [cat.id], goto: page3), jump(select_field, :absent, goto: page2)]
      do_request form_params(select_field => { required: true }, page1 => { logic: { jumps: } })

      assert_status 200
      expect(page1.reload.logic).to eq({ 'jumps' => jumps })
    end

    example 'Drops every jump on an unknown option, also with known options, without an error', document: false do
      jumps = [
        jump(select_field, :one_of, %w[unknown-option-1], goto: page3),
        jump(select_field, :one_of, ['unknown-option-2', dog.id], goto: page3),
        jump(select_field, :one_of, [dog.id], goto: 'end')
      ]
      do_request form_params(page1 => { logic: { jumps: } })

      assert_status 200
      expect(page1.reload.logic).to eq({ 'jumps' => [jumps.third] })
    end

    example 'Drops the jump on an option deleted in the same request', document: false do
      options = [{ id: dog.id, title_multiloc: dog.title_multiloc }]
      jumps = [jump(select_field, :one_of, [cat.id], goto: page3), jump(select_field, :one_of, [dog.id], goto: 'end')]
      do_request form_params(select_field => { options: }, page1 => { logic: { jumps: } })

      assert_status 200
      expect(page1.reload.logic).to eq({ 'jumps' => [jumps.second] })
    end

    example 'Stores a jump on a new option, which it refers to by the id the option is sent with', document: false do
      bird_id = '00000000-0000-4000-8000-00000000b1d0'
      options = [
        { id: cat.id, title_multiloc: cat.title_multiloc },
        { id: dog.id, title_multiloc: dog.title_multiloc },
        { id: bird_id, title_multiloc: { en: 'Bird' } }
      ]
      jumps = [jump(select_field, :one_of, [bird_id], goto: page3)]
      do_request form_params(select_field => { options: }, page1 => { logic: { jumps: } })

      assert_status 200
      expect(select_field.reload.options.find_by(title_multiloc: { en: 'Bird' }).id).to eq bird_id
      expect(page1.reload.logic).to eq({ 'jumps' => jumps })
    end

    example 'Keeps linear scale jumps on the lowest and highest value of the scale', document: false do
      jumps = [jump(scale_field, :one_of, [5], goto: 'end'), jump(scale_field, :one_of, [1], goto: page3)]
      do_request form_params(page2 => { logic: { jumps: } })

      assert_status 200
      expect(stored_values(page2)).to eq [5, 1]
    end

    example 'Drops linear scale jumps on a string or on a value outside the scale without an error', document: false do
      jumps = [0, 1, '2', 6, 99, 'yes'].map { |value| jump(scale_field, :one_of, [value], goto: 'end') }
      do_request form_params(page2 => { logic: { jumps: } })

      assert_status 200
      expect(stored_values(page2)).to eq [1]
    end

    example 'Keeps the no-answer jump of a linear scale that is made required', document: false do
      jumps = [jump(scale_field, :one_of, [2], goto: 'end'), jump(scale_field, :absent, goto: page3), jump(scale_field, :none_of, [2], goto: page3)]
      store_field_logic(page2, { 'jumps' => jumps })
      do_request form_params(scale_field => { required: true }, page2 => { logic: { jumps: } })

      assert_status 200
      expect(scale_field.reload.required).to be true
      expect(page2.reload.logic).to eq({ 'jumps' => jumps })
    end

    example 'Drops the linear scale jumps above a lowered maximum', document: false do
      jumps = [3, 4, 5].map { |value| jump(scale_field, :one_of, [value], goto: 'end') }
      store_field_logic(page2, { 'jumps' => jumps })
      do_request form_params(scale_field => { maximum: 3 }, page2 => { logic: { jumps: } })

      assert_status 200
      expect(scale_field.reload.maximum).to eq 3
      expect(stored_values(page2)).to eq [3]
    end

    example 'Stores the jumps of several questions on the same page, and its next page', document: false do
      other_select = create(:custom_field_select, :with_options, resource: custom_form)
      fields = [page1, select_field, other_select, page2, scale_field, page3, form_end]
      logic = {
        'jumps' => [
          jump(other_select, :one_of, [other_select.options.first.id], goto: 'end'),
          jump(select_field, :one_of, [cat.id], goto: page3)
        ],
        'next' => page2.id
      }
      request = { custom_fields: fields.map { |field| field_params(field, **(field == page1 ? { logic: } : {})) } }
      do_request request

      assert_status 200
      expect(response_logic(page1)).to eq logic
    end

    example 'Keeps the logic of a page that the request sends without logic', document: false do
      logic = { 'jumps' => [jump(select_field, :one_of, [cat.id], goto: page3)], 'next' => page3.id }
      store_field_logic(page1, logic)
      do_request form_params(page1 => { title_multiloc: { en: 'Changed title' } })

      assert_status 200
      expect(page1.reload.title_multiloc).to eq({ 'en' => 'Changed title' })
      expect(page1.logic).to eq logic
    end

    example 'Removes the logic of a page when the request sends empty logic', document: false do
      store_field_logic(page1, { 'jumps' => [jump(select_field, :one_of, [cat.id], goto: page3)] })
      do_request form_params(page1 => { logic: {} })

      assert_status 200
      expect(page1.reload.logic).to eq({})
    end

    example '[error] Rejects a disabled page and persists nothing', document: false do
      do_request form_params(
        page3 => { enabled: false },
        select_field => { title_multiloc: { en: 'Changed title' } },
        page1 => { logic: { jumps: [jump(select_field, :one_of, [cat.id], goto: page3)] } }
      )

      assert_status 422
      expect(json_response_body[:errors]).to eq({ '4': { enabled: [{ error: 'inclusion', value: false }] } })
      expect(page3.reload.enabled).to be true
      expect(select_field.reload.title_multiloc).not_to eq({ 'en' => 'Changed title' })
      expect(page1.reload.logic).to eq({})
    end

    example '[error] Rejects a disabled end page', document: false do
      do_request form_params(form_end => { enabled: false })

      assert_status 422
      expect(json_response_body[:errors]).to eq({ '5': { enabled: [{ error: 'inclusion', value: false }] } })
    end

    example '[error] Rejects a new disabled page', document: false do
      request = form_params
      request[:custom_fields].insert(4, { id: '00000000-0000-4000-8000-000000001483', input_type: 'page', page_layout: 'default', enabled: false, title_multiloc: { en: 'New page' } })

      expect { do_request request }.not_to change(CustomField, :count)
      assert_status 422
      expect(json_response_body[:errors]).to eq({ '4': { enabled: [{ error: 'inclusion', value: false }] } })
    end

    example 'Allows a disabled question', document: false do
      do_request form_params(scale_field => { enabled: false })

      assert_status 200
      expect(scale_field.reload.enabled).to be false
    end

    example 'Enables a new page that the request does not say is enabled', document: false do
      request = form_params
      request[:custom_fields].insert(4, { id: '00000000-0000-4000-8000-000000001483', input_type: 'page', page_layout: 'default', title_multiloc: { en: 'New page' } })
      do_request request

      assert_status 200
      expect(CustomField.find_by(resource: custom_form, title_multiloc: { en: 'New page' }).enabled).to be true
    end

    example '[error] Rejects the old target form_end', document: false do
      do_request form_params(page1 => { logic: { next: 'form_end' } })

      assert_status 422
      expect(logic_errors).to eq({ '0': [{ error: 'unknown_target', path: 'next', value: 'form_end' }] })
    end

    example '[error] Rejects logic in the old format', document: false do
      do_request form_params(
        page1 => { logic: { next_page_id: page3.id } },
        select_field => { logic: { rules: [{ if: cat.id, goto_page_id: page3.id }] } }
      )

      assert_status 422
      expect(logic_errors.keys).to eq %i[0 1]
      expect(logic_errors.values.flatten.pluck(:error).uniq).to eq ['unknown_key']
      expect(page1.reload.logic).to eq({})
    end

    example '[error] Rejects a jump that goes backwards', document: false do
      do_request form_params(page2 => { logic: { jumps: [jump(scale_field, :one_of, [1], goto: page1)] } })

      assert_status 422
      expect(logic_errors).to eq({ '2': [{ error: 'target_not_forward', path: 'jumps.0.goto', value: page1.id }] })
    end

    example '[error] Rejects a next page that is the page itself', document: false do
      do_request form_params(page2 => { logic: { next: page2.id } })

      assert_status 422
      expect(logic_errors).to eq({ '2': [{ error: 'target_not_forward', path: 'next', value: page2.id }] })
    end

    example '[error] Rejects a jump to a question', document: false do
      do_request form_params(page1 => { logic: { jumps: [jump(select_field, :one_of, [cat.id], goto: scale_field)] } })

      assert_status 422
      expect(logic_errors).to eq({ '0': [{ error: 'unknown_target', path: 'jumps.0.goto', value: scale_field.id }] })
    end

    example '[error] Persists none of the changes when logic is invalid', document: false do
      do_request form_params(
        select_field => { title_multiloc: { en: 'Changed title' } },
        page1 => { logic: { jumps: [jump(select_field, :one_of, [cat.id], goto: page3)] } },
        page2 => { logic: { jumps: [jump(scale_field, :one_of, [1], goto: page1)] } }
      )

      assert_status 422
      expect(select_field.reload.title_multiloc).not_to eq({ 'en' => 'Changed title' })
      expect(page1.reload.logic).to eq({})
      expect(page2.reload.logic).to eq({})
    end

    example '[error] Persists no logic when the target page does not exist', document: false do
      do_request form_params(page1 => { logic: { next: 'missing-page' } })

      assert_status 422
      expect(logic_errors).to eq({ '0': [{ error: 'unknown_target', path: 'next', value: 'missing-page' }] })
      expect(page1.reload.logic).to eq({})
    end

    context 'when logic is invalid' do
      let(:invalid_logic) { { logic: { jumps: [jump(scale_field, :one_of, [1], goto: page1)] } } }

      example '[error] Keeps a field left out of the request and its answers', document: false do
        text_field = create(:custom_field_text, resource: custom_form, key: 'text_field')
        response = create(:idea, project: phase.project, creation_phase: phase, phases: [phase], custom_field_answers: [
          build(:custom_field_answer, key: 'text_field', value: 'Keep me', custom_field: text_field)
        ])
        do_request form_params(page2 => invalid_logic)

        assert_status 422
        expect(CustomField.exists?(text_field.id)).to be true
        expect(CustomFieldAnswer.where(answerable: response).pluck(:key, :value)).to eq [['text_field', 'Keep me']]
      end

      example '[error] Creates no new field and no new option', document: false do
        request = form_params(
          select_field => {
            options: [
              { id: cat.id, title_multiloc: cat.title_multiloc },
              { id: dog.id, title_multiloc: dog.title_multiloc },
              { id: '00000000-0000-4000-8000-00000000b1d0', title_multiloc: { en: 'Bird' } }
            ]
          },
          page2 => invalid_logic
        )
        request[:custom_fields].insert(4, { id: '00000000-0000-4000-8000-000000001483', input_type: 'page', page_layout: 'default', title_multiloc: { en: 'New page' } })

        expect { do_request request }.not_to change(CustomField, :count)
        assert_status 422
        expect(select_field.options.reload.pluck(:key)).to match_array %w[cat dog]
      end

      example '[error] Keeps an option left out of the request and the jump that uses it', document: false do
        logic = { 'jumps' => [jump(select_field, :one_of, [dog.id], goto: page3)] }
        store_field_logic(page1, logic)
        do_request form_params(
          select_field => { options: [{ id: cat.id, title_multiloc: cat.title_multiloc }] },
          page1 => { logic: },
          page2 => invalid_logic
        )

        assert_status 422
        expect(select_field.options.reload.pluck(:key)).to match_array %w[cat dog]
        expect(page1.reload.logic).to eq logic
      end

      example '[error] Does not mark the form as updated and logs no activity', document: false do
        custom_form.update_column(:fields_last_updated_at, 1.day.ago)
        last_updated_at = custom_form.reload.fields_last_updated_at

        expect { do_request form_params(select_field => { title_multiloc: { en: 'Changed title' } }, page2 => invalid_logic) }
          .not_to have_enqueued_job(LogActivityJob)
        assert_status 422
        expect(custom_form.reload.fields_last_updated_at).to eq last_updated_at
      end
    end

    context 'with a rating question' do
      let!(:rating_field) { create(:custom_field_rating, resource: custom_form, key: 'rating_field', maximum: 5, required: false) }

      # The rating question is on page 2, after the linear scale.
      def rating_request(page2_logic: nil, **attributes)
        form_params(page2 => page2_logic ? { logic: page2_logic } : {}).tap do |request|
          request[:custom_fields].insert(4, field_params(rating_field, **attributes))
        end
      end

      example 'Stores jumps on every value of the rating and on no answer', document: false do
        jumps = (1..5).map { |value| jump(rating_field, :one_of, [value], goto: value.odd? ? page3 : 'end') } +
                [jump(rating_field, :absent, goto: page3)]
        do_request rating_request(page2_logic: { jumps: })

        assert_status 200
        expect(response_logic(page2)).to eq({ 'jumps' => jumps })
        expect(page2.reload.logic).to eq({ 'jumps' => jumps })
      end

      example 'Stores the jumps on a new rating question', document: false do
        new_rating_id = '00000000-0000-4000-8000-0000000000a1'
        request = form_params
        request[:custom_fields].insert(4, { id: new_rating_id, input_type: 'rating', title_multiloc: { en: 'New rating' }, maximum: 3 })
        request[:custom_fields][2][:logic] = { jumps: [{ when: { all: [{ field: new_rating_id, op: 'one_of', value: [3] }] }, goto: 'end' }] }
        do_request request

        assert_status 200
        expect(page2.reload.logic['jumps'].first['when']).to eq({ 'all' => [{ 'field' => new_rating_id, 'op' => 'one_of', 'value' => [3] }] })
      end

      example 'Stores a rating jump that goes to a new page', document: false do
        new_page_id = '00000000-0000-4000-8000-000000001483'
        request = rating_request(page2_logic: { jumps: [jump(rating_field, :one_of, [2], goto: new_page_id)] })
        request[:custom_fields].insert(5, { id: new_page_id, input_type: 'page', page_layout: 'default', title_multiloc: { en: 'New page' } })
        do_request request

        assert_status 200
        expect(page2.reload.logic).to eq({ 'jumps' => [jump(rating_field, :one_of, [2], goto: new_page_id)] })
      end

      example 'Drops rating jumps on a string or on a value outside the rating without an error', document: false do
        jumps = [0, 1, '2', 6, 'yes'].map { |value| jump(rating_field, :one_of, [value], goto: 'end') }
        do_request rating_request(page2_logic: { jumps: })

        assert_status 200
        expect(stored_values(page2)).to eq [1]
      end

      example 'Keeps the no-answer jump of a rating question that is made required', document: false do
        jumps = [jump(rating_field, :absent, goto: page3), jump(rating_field, :present, goto: 'end')]
        do_request rating_request(required: true, page2_logic: { jumps: })

        assert_status 200
        expect(page2.reload.logic).to eq({ 'jumps' => jumps })
      end

      example 'Drops the rating jumps above a lowered maximum', document: false do
        jumps = [jump(rating_field, :one_of, [4], goto: 'end'), jump(rating_field, :one_of, [3], goto: page3)]
        do_request rating_request(maximum: 3, page2_logic: { jumps: })

        assert_status 200
        expect(rating_field.reload.maximum).to eq 3
        expect(stored_values(page2)).to eq [3]
      end

      example '[error] Rejects a rating jump that goes backwards and persists nothing', document: false do
        do_request rating_request(title_multiloc: { en: 'Changed title' }, page2_logic: { jumps: [jump(rating_field, :one_of, [1], goto: page1)] })

        assert_status 422
        expect(logic_errors).to eq({ '2': [{ error: 'target_not_forward', path: 'jumps.0.goto', value: page1.id }] })
        expect(rating_field.reload.title_multiloc).not_to eq({ 'en' => 'Changed title' })
        expect(page2.reload.logic).to eq({})
      end

      example 'Drops keys that a jump does not have', document: false do
        do_request rating_request(page2_logic: { jumps: [jump(rating_field, :one_of, [1], goto: 'end').merge('extra' => 'x')] })

        assert_status 200
        expect(page2.reload.logic).to eq({ 'jumps' => [jump(rating_field, :one_of, [1], goto: 'end')] })
      end
    end

    context 'with a sentiment scale question' do
      let!(:sentiment_field) { create(:custom_field_sentiment_linear_scale, resource: custom_form) }
      let(:sentiment_request) do
        form_params(page2 => { logic: { jumps: [jump(sentiment_field, :one_of, [1], goto: 'end')] } }).tap do |request|
          request[:custom_fields].insert(4, field_params(sentiment_field))
        end
      end

      example 'Stores a jump on it with advanced survey logic', document: false do
        SettingsService.new.activate_feature!('advanced_survey_logic')
        do_request sentiment_request

        assert_status 200
        expect(page2.reload.logic).to eq({ 'jumps' => [jump(sentiment_field, :one_of, [1], goto: 'end')] })
      end

      example 'Drops a jump on it without advanced survey logic', document: false do
        do_request sentiment_request

        assert_status 200
        expect(page2.reload.logic).to eq({})
      end
    end

    context 'with a number question' do
      let!(:number_field) { create(:custom_field_number, resource: custom_form, required: false) }
      let(:number_jumps) do
        [
          jump(number_field, :lt, 18, goto: page3),
          jump(number_field, :lte, 64.5, goto: 'end'),
          jump(number_field, :eq, 100, goto: page3),
          jump(number_field, :absent, goto: 'end')
        ]
      end

      def number_request(jumps)
        form_params(page2 => { logic: { jumps: } }).tap do |request|
          request[:custom_fields].insert(4, field_params(number_field))
        end
      end

      example 'Stores comparisons on it in the order sent, with advanced survey logic', document: false do
        SettingsService.new.activate_feature!('advanced_survey_logic')
        do_request number_request(number_jumps)

        assert_status 200
        expect(page2.reload.logic).to eq({ 'jumps' => number_jumps })
      end

      example 'Drops jumps on it without advanced survey logic', document: false do
        do_request number_request(number_jumps)

        assert_status 200
        expect(page2.reload.logic).to eq({})
      end

      example '[error] Rejects a comparison with a value that is not a number', document: false do
        SettingsService.new.activate_feature!('advanced_survey_logic')
        do_request number_request([jump(number_field, :gt, '18', goto: page3)])

        assert_status 422
        expect(logic_errors).to eq({ '2': [{ error: 'invalid_value', path: 'jumps.0.when.all.0', value: '18' }] })
      end
    end

    context 'with a matrix question' do
      let!(:matrix_field) { create(:custom_field_matrix_linear_scale, resource: custom_form, required: false) }
      let(:statement) { matrix_field.matrix_statements.first }
      let(:other_statement) { matrix_field.matrix_statements.last }

      def matrix_params(statements = matrix_field.matrix_statements)
        field_params(matrix_field, matrix_statements: statements.map { |s| { id: s.id, title_multiloc: s.title_multiloc } })
      end

      def matrix_request(page2_logic: nil, page3_logic: nil, statements: matrix_field.matrix_statements)
        overrides = {}
        overrides[page2] = { logic: page2_logic } if page2_logic
        overrides[page3] = { logic: page3_logic } if page3_logic
        form_params(overrides).tap { |request| request[:custom_fields].insert(4, matrix_params(statements)) }
      end

      example 'Stores jumps and a display condition on its statements with advanced survey logic', document: false do
        SettingsService.new.activate_feature!('advanced_survey_logic')
        jumps = [statement_jump(statement, :one_of, [1], goto: 'end'), statement_jump(other_statement, :none_of, [4, 5], goto: page3)]
        display = { 'all' => [{ 'field' => matrix_field.id, 'statement' => statement.id, 'op' => 'one_of', 'value' => [1, 2] }] }
        do_request matrix_request(page2_logic: { jumps: }, page3_logic: { display: })

        assert_status 200
        expect(page2.reload.logic).to eq({ 'jumps' => jumps })
        expect(page3.reload.logic).to eq({ 'display' => display })
      end

      example 'Stores a jump on a statement created in the same request', document: false do
        SettingsService.new.activate_feature!('advanced_survey_logic')
        new_id = '00000000-0000-4000-8000-0000000000c1'
        request = matrix_request(page2_logic: { jumps: [{ when: { all: [{ field: matrix_field.id, statement: new_id, op: 'present' }] }, goto: 'end' }] })
        request[:custom_fields][4][:matrix_statements] << { id: new_id, title_multiloc: { en: 'New statement' } }
        do_request request

        assert_status 200
        expect(page2.reload.logic['jumps'].sole['when']).to eq('all' => [{ 'field' => matrix_field.id, 'statement' => new_id, 'op' => 'present' }])
      end

      example 'Drops jumps on it without advanced survey logic', document: false do
        do_request matrix_request(page2_logic: { jumps: [statement_jump(statement, :one_of, [1], goto: 'end')] })

        assert_status 200
        expect(page2.reload.logic).to eq({})
      end

      example 'Drops a jump on a statement deleted in the same request, and one on the whole matrix', document: false do
        SettingsService.new.activate_feature!('advanced_survey_logic')
        jumps = [statement_jump(statement, :one_of, [1], goto: 'end'), jump(matrix_field, :present, goto: 'end'), statement_jump(other_statement, :absent, goto: page3)]
        do_request matrix_request(page2_logic: { jumps: }, statements: [other_statement])

        assert_status 200
        expect(page2.reload.logic).to eq({ 'jumps' => [statement_jump(other_statement, :absent, goto: page3)] })
      end

      example '[error] Rejects a statement of another question', document: false do
        SettingsService.new.activate_feature!('advanced_survey_logic')
        condition = { 'field' => scale_field.id, 'statement' => statement.id, 'op' => 'present' }
        do_request matrix_request(page2_logic: { jumps: [{ 'when' => { 'all' => [condition] }, 'goto' => 'end' }] })

        assert_status 422
        expect(logic_errors).to eq({ '2': [{ error: 'statement_not_allowed', path: 'jumps.0.when.all.0', value: statement.id }] })
      end
    end

    context 'with a new multiselect question' do
      let(:multiselect_id) { '00000000-0000-4000-8000-0000000000b1' }
      let(:option_a) { '00000000-0000-4000-8000-00000000000a' }
      let(:option_b) { '00000000-0000-4000-8000-00000000000b' }

      def multiselect_request(jumps)
        form_params(page1 => { logic: { jumps: } }).tap do |request|
          request[:custom_fields].insert(2, {
            id: multiselect_id,
            input_type: 'multiselect',
            title_multiloc: { en: 'New multiselect' },
            options: [{ id: option_a, title_multiloc: { en: 'A' } }, { id: option_b, title_multiloc: { en: 'B' } }]
          })
        end
      end

      def multiselect_jump(op, values, goto:)
        { 'when' => { 'all' => [{ 'field' => multiselect_id, 'op' => op, 'value' => values }] }, 'goto' => goto }
      end

      example 'Drops its jumps without advanced survey logic', document: false do
        do_request multiselect_request([multiselect_jump('contains_any', [option_a], goto: page3.id)])

        assert_status 200
        expect(page1.reload.logic).to eq({})
      end

      example 'Stores its jumps with advanced survey logic, in their order', document: false do
        SettingsService.new.activate_feature!('advanced_survey_logic')
        jumps = [
          multiselect_jump('contains_all', [option_a, option_b], goto: 'end'),
          multiselect_jump('contains_any', [option_a], goto: page3.id),
          multiselect_jump('none_of', [option_a], goto: page2.id),
          {
            'when' => { 'any' => [{ 'field' => multiselect_id, 'op' => 'contains_other_than', 'value' => [option_a] }, logic_condition(select_field, :one_of, [cat.id])] },
            'goto' => page3.id
          }
        ]
        do_request multiselect_request(jumps)

        assert_status 200
        expect(response_logic(page1)).to eq({ 'jumps' => jumps })
      end
    end

    example 'Drops a new jump on a multiselect question created before multiselect logic was discontinued without jumps', document: false do
      multiselect_field = create(:custom_field_multiselect, :with_options, resource: custom_form, created_at: Time.utc(2025, 6, 1)).tap { |field| field.insert_at(2) }
      request = form_params(page1 => { logic: { jumps: [jump(multiselect_field, :contains_any, [multiselect_field.options.first.id], goto: page3)] } })
      request[:custom_fields].insert(2, field_params(multiselect_field))
      do_request request

      assert_status 200
      expect(page1.reload.logic).to eq({})
    end

    example 'Drops the stored jumps of a multiselect question created after multiselect logic was discontinued', document: false do
      # As in a copy of a survey whose multiselect question kept its logic.
      multiselect_field = create(:custom_field_multiselect, :with_options, resource: custom_form).tap { |field| field.insert_at(2) }
      select_jump = jump(select_field, :one_of, [cat.id], goto: page3)
      logic = { 'jumps' => [jump(multiselect_field, :contains_any, [multiselect_field.options.first.id], goto: page3), select_jump] }
      store_field_logic(page1, logic)
      request = form_params(page1 => { logic: })
      request[:custom_fields].insert(2, field_params(multiselect_field))
      do_request request

      assert_status 200
      expect(page1.reload.logic).to eq({ 'jumps' => [select_jump] })
    end

    example 'Keeps the stored jumps of a multiselect question created just before multiselect logic was discontinued, not of one created at that time', document: false do
      before_cutoff, at_cutoff = [Time.utc(2026, 1, 17, 23, 59, 59), Time.utc(2026, 1, 18)].map.with_index do |created_at, index|
        create(:custom_field_multiselect, :with_options, resource: custom_form, created_at:).tap { |field| field.insert_at(2 + index) }
      end
      kept_jump = jump(before_cutoff, :contains_any, [before_cutoff.options.first.id], goto: page3)
      logic = { 'jumps' => [kept_jump, jump(at_cutoff, :contains_any, [at_cutoff.options.first.id], goto: page3)] }
      store_field_logic(page1, logic)
      request = form_params(page1 => { logic: })
      request[:custom_fields].insert(2, field_params(before_cutoff), field_params(at_cutoff))
      do_request request

      assert_status 200
      expect(page1.reload.logic).to eq({ 'jumps' => [kept_jump] })
    end

    context 'with a multiselect question created before multiselect logic was discontinued' do
      let!(:multiselect_field) do
        create(:custom_field_multiselect, :with_options, resource: custom_form, created_at: Time.utc(2025, 6, 1)).tap { |field| field.insert_at(2) }
      end
      let(:first_option) { multiselect_field.options.first }
      let(:stored_logic) { { 'jumps' => [jump(multiselect_field, :contains_any, [first_option.id], goto: page3)] } }

      before { store_field_logic(page1, stored_logic) }

      def multiselect_request(page1_logic: nil, **attributes)
        form_params(page1 => page1_logic ? { logic: page1_logic } : {}).tap do |request|
          request[:custom_fields].insert(2, field_params(multiselect_field, **attributes))
        end
      end

      example 'Keeps its jumps on save when the request does not send logic', document: false do
        do_request multiselect_request

        assert_status 200
        expect(page1.reload.logic).to eq stored_logic
      end

      example 'Keeps its jumps on save when another attribute changes', document: false do
        do_request multiselect_request(title_multiloc: { en: 'Changed title' }, page1_logic: stored_logic)

        assert_status 200
        expect(multiselect_field.reload.title_multiloc).to eq({ 'en' => 'Changed title' })
        expect(response_logic(page1)).to eq stored_logic
      end

      example 'Stores changes to its jumps', document: false do
        logic = {
          'jumps' => [
            jump(multiselect_field, :contains_any, [first_option.id], goto: 'end'),
            jump(multiselect_field, :contains_other_than, [first_option.id], goto: page3)
          ]
        }
        do_request multiselect_request(page1_logic: logic)

        assert_status 200
        expect(response_logic(page1)).to eq logic
      end

      example 'Removes its only jump when the option of that jump is deleted in the same request', document: false do
        options = multiselect_field.options.drop(1).map { |option| { id: option.id, title_multiloc: option.title_multiloc } }
        do_request multiselect_request(options:, page1_logic: stored_logic)

        assert_status 200
        expect(page1.reload.logic).to eq({})
      end

      example '[error] Rejects a jump on it that goes backwards', document: false do
        do_request multiselect_request(page1_logic: { jumps: [jump(multiselect_field, :contains_any, [first_option.id], goto: page1)] })

        assert_status 422
        expect(logic_errors).to eq({ '0': [{ error: 'target_not_forward', path: 'jumps.0.goto', value: page1.id }] })
        expect(page1.reload.logic).to eq stored_logic
      end
    end

    example 'Keeps the jumps on a multiselect image question created before multiselect logic was discontinued', document: false do
      image_field = create(:custom_field_multiselect_image, :with_options, resource: custom_form, created_at: Time.utc(2025, 6, 1))
      image_field.insert_at(2)
      logic = { 'jumps' => [jump(image_field, :contains_any, [image_field.options.first.id], goto: page3)] }
      store_field_logic(page1, logic)
      request = form_params(page1 => { logic: })
      request[:custom_fields].insert(2, field_params(image_field))
      do_request request

      assert_status 200
      expect(page1.reload.logic).to eq logic
    end

    example 'Drops a jump on a ranking question', document: false do
      ranking_field = create(:custom_field_ranking, :with_options, resource: custom_form)
      request = form_params(page2 => { logic: { jumps: [jump(ranking_field, :contains_any, [ranking_field.options.first.id], goto: 'end')] } })
      request[:custom_fields].insert(4, field_params(ranking_field))
      do_request request

      assert_status 200
      expect(page2.reload.logic).to eq({})
    end

    context 'with logic the form builder cannot show' do
      let(:cat_condition) { logic_condition(select_field, :one_of, [cat.id]) }
      let(:cat_jump) { jump(select_field, :one_of, [cat.id], goto: page3) }

      example '[error] Rejects a rule with a condition the builder cannot show', document: false do
        SettingsService.new.activate_feature!('advanced_survey_logic')
        conditions = [logic_condition(scale_field, :one_of, [3]), logic_condition(scale_field, :gte, 3)]
        do_request form_params(page2 => { logic: { jumps: [{ 'when' => { 'any' => conditions }, 'goto' => page3.id }] } })

        assert_status 422
        expect(logic_errors).to eq({ '2': [{ error: 'operator_not_supported', path: 'jumps.0.when.any.1', value: 'gte' }] })
        expect(page2.reload.logic).to eq({})
      end

      example '[error] Rejects a rule of more than 20 conditions', document: false do
        SettingsService.new.activate_feature!('advanced_survey_logic')
        do_request form_params(page3 => { logic: { display: { 'all' => Array.new(21) { cat_condition } } } })

        assert_status 422
        expect(logic_errors).to eq({ '4': [{ error: 'too_many_conditions', path: 'display', value: 21 }] })
      end

      example '[error] Rejects a negated condition', document: false do
        do_request form_params(page1 => { logic: { jumps: [{ 'when' => { 'not' => cat_condition }, 'goto' => page3.id }] } })

        assert_status 422
        expect(logic_errors).to eq({ '0': [{ error: 'unsupported_condition', path: 'jumps.0.when' }] })
      end

      example '[error] Rejects a condition outside a rule', document: false do
        SettingsService.new.activate_feature!('advanced_survey_logic')
        do_request form_params(page1 => { logic: { jumps: [{ 'when' => cat_condition, 'goto' => page3.id }] } }, page3 => { logic: { display: cat_condition } })

        assert_status 422
        expect(logic_errors).to eq({
          '0': [{ error: 'bare_condition', path: 'jumps.0.when' }],
          '4': [{ error: 'bare_condition', path: 'display' }]
        })
        expect(logic_rows(custom_form)).to be_empty
      end

      example '[error] Never stores a negated or nested display condition', document: false do
        SettingsService.new.activate_feature!('advanced_survey_logic')
        nested = { 'any' => [cat_condition, { 'all' => [cat_condition, { 'field' => scale_field.id, 'op' => 'present' }] }] }
        do_request form_params(page3 => { logic: { display: nested } }, scale_field => { logic: { display: { 'not' => cat_condition } } })

        assert_status 422
        expect(logic_errors).to eq({
          '3': [{ error: 'unsupported_condition', path: 'display' }],
          '4': [{ error: 'unsupported_condition', path: 'display.any.1' }]
        })
        expect(logic_rows(custom_form)).to be_empty
      end

      example '[error] Rejects a comparison on a scale', document: false do
        do_request form_params(page2 => { logic: { jumps: [jump(scale_field, :gte, 3, goto: page3)] } })

        assert_status 422
        expect(logic_errors).to eq({ '2': [{ error: 'operator_not_supported', path: 'jumps.0.when.all.0', value: 'gte' }] })
      end

      example 'Stores a jump on several answers, like a display condition', document: false do
        SettingsService.new.activate_feature!('advanced_survey_logic')
        jumps = [jump(select_field, :one_of, [cat.id, dog.id], goto: page3)]
        do_request form_params(page1 => { logic: { jumps: } }, page2 => { logic: { jumps: [jump(scale_field, :one_of, [3, 4], goto: page3)] } })

        assert_status 200
        expect(page1.reload.logic).to eq({ 'jumps' => jumps })
        expect(page2.reload.logic['jumps'].first['when']).to eq({ 'all' => [{ 'field' => scale_field.id, 'op' => 'one_of', 'value' => [3, 4] }] })
      end

      example 'Drops a jump on several answers without advanced survey logic', document: false do
        do_request form_params(page1 => { logic: { jumps: [jump(select_field, :one_of, [cat.id, dog.id], goto: page3), cat_jump] } })

        assert_status 200
        expect(page1.reload.logic).to eq({ 'jumps' => [cat_jump] })
      end

      example '[error] Rejects eq on a scale', document: false do
        do_request form_params(page2 => { logic: { jumps: [jump(scale_field, :eq, 3, goto: page3)] } })

        assert_status 422
        expect(logic_errors).to eq({ '2': [{ error: 'operator_not_supported', path: 'jumps.0.when.all.0', value: 'eq' }] })
      end

      example 'Stores the conditions the builder makes', document: false do
        jumps = [
          jump(select_field, :none_of, [cat.id], goto: 'end'),
          jump(select_field, :present, goto: page2),
          cat_jump
        ]
        do_request form_params(page1 => { logic: { jumps: } }, page2 => { logic: { jumps: [jump(scale_field, :none_of, [1, 2], goto: page3)] } })

        assert_status 200
        expect(page1.reload.logic).to eq({ 'jumps' => jumps })
        expect(page2.reload.logic).to eq({ 'jumps' => [jump(scale_field, :none_of, [1, 2], goto: page3)] })
      end

      example 'Stores all or any of several conditions', document: false do
        SettingsService.new.activate_feature!('advanced_survey_logic')
        jumps = [
          { 'when' => { 'all' => [cat_condition, logic_condition(select_field, :present)] }, 'goto' => page3.id },
          { 'when' => { 'any' => [logic_condition(select_field, :absent), cat_condition] }, 'goto' => 'end' }
        ]
        display = { 'any' => [{ 'field' => select_field.id, 'op' => 'one_of', 'value' => [dog.id] }, { 'field' => scale_field.id, 'op' => 'absent' }] }
        do_request form_params(page1 => { logic: { jumps: } }, page3 => { logic: { display: } })

        assert_status 200
        expect(page1.reload.logic).to eq({ 'jumps' => jumps })
        expect(page3.reload.logic).to eq({ 'display' => display })
      end

      example 'Drops a jump on several conditions without advanced survey logic', document: false do
        two_conditions = { 'when' => { 'all' => [cat_condition, logic_condition(select_field, :present)] }, 'goto' => page3.id }
        do_request form_params(page1 => { logic: { jumps: [two_conditions, cat_jump] } })

        assert_status 200
        expect(page1.reload.logic).to eq({ 'jumps' => [cat_jump] })
      end
    end

    example 'Drops a jump on a text question', document: false do
      text_field = create(:custom_field_text, resource: custom_form)
      request = form_params(page2 => { logic: { jumps: [jump(text_field, :eq, 'yes', goto: 'end')] } })
      request[:custom_fields].insert(4, field_params(text_field))
      do_request request

      assert_status 200
      expect(page2.reload.logic).to eq({})
    end
  end
end
