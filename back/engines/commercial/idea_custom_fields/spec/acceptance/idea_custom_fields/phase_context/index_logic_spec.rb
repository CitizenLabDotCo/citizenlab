# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Idea Custom Fields' do
  explanation 'Survey logic in the custom fields of a phase.'
  before { header 'Content-Type', 'application/json' }

  get 'web_api/v1/phases/:phase_id/custom_fields' do
    parameter :copy, 'Return non-persisted copies of all custom fields with new IDs', type: :boolean, required: false
    parameter :public_fields, 'Only return custom fields that are visible to the public', type: :boolean, required: false

    let(:phase) { create(:native_survey_phase, with_permissions: true) }
    let(:phase_id) { phase.id }
    let(:custom_form) { create(:custom_form, participation_context: phase) }
    let!(:page1) { create(:custom_field_page, resource: custom_form, key: 'page1') }
    let!(:select_field) do
      create(:custom_field_select, resource: custom_form, key: 'select_field').tap do |field|
        create(:custom_field_option, custom_field: field, key: 'cat')
        create(:custom_field_option, custom_field: field, key: 'dog')
      end
    end
    let!(:scale_field) { create(:custom_field_linear_scale, resource: custom_form, key: 'scale_field', maximum: 5) }
    let!(:page2) { create(:custom_field_page, resource: custom_form, key: 'page2') }
    let!(:disabled_field) { create(:custom_field_select, :with_options, resource: custom_form, key: 'disabled_field', enabled: false) }
    let!(:page3) { create(:custom_field_page, resource: custom_form, key: 'page3') }
    let!(:form_end) { create(:custom_field_form_end_page, resource: custom_form) }

    let(:cat) { select_field.options.find_by(key: 'cat') }
    let(:dog) { select_field.options.find_by(key: 'dog') }

    let(:page1_jumps) do
      [
        jump(select_field, :none_of, [cat.id], goto: 'end'),
        jump(scale_field, :eq, 2, goto: 'end'),
        jump(select_field, :one_of, [cat.id], goto: page3),
        jump(scale_field, :absent, goto: page3),
        jump(select_field, :absent, goto: page2)
      ]
    end
    let(:page2_logic) { { 'jumps' => [jump(disabled_field, :one_of, [disabled_field.options.first.id], goto: 'end')], 'next' => 'end' } }

    before do
      store_field_logic(page1, { 'jumps' => page1_jumps })
      store_field_logic(page2, page2_logic)
    end

    def data_for(field)
      response_data.find { |data| data[:id] == field.id }
    end

    def logic_of(field)
      data_for(field).dig(:attributes, :logic).deep_stringify_keys
    end

    context 'when a resident fills in the survey' do
      before { header_token_for create(:user) }

      example 'Returns the logic of the enabled pages, without the jumps on questions residents are not shown', document: false do
        do_request(public_fields: true)

        assert_status 200
        expect(response_data.pluck(:id)).not_to include(disabled_field.id)
        expect(logic_of(page1)).to eq({ 'jumps' => page1_jumps })
        expect(logic_of(page2)).to eq({ 'next' => 'end' })
        expect(logic_of(select_field)).to eq({})
      end

      example 'Returns the logic program, with answer keys, for survey pages loaded before the release', document: false do
        do_request(public_fields: true)

        assert_status 200
        expect(json_response_body.dig(:meta, :logic_program)).to eq({
          pages: [
            {
              id: page1.id,
              fields: [select_field.id, scale_field.id],
              jumps: [
                { when: { field: select_field.id, op: 'none_of', value: ['cat'] }, goto: form_end.id },
                { when: { field: scale_field.id, op: 'eq', value: 2 }, goto: form_end.id },
                { when: { field: select_field.id, op: 'one_of', value: ['cat'] }, goto: page3.id },
                { when: { field: scale_field.id, op: 'absent' }, goto: page3.id },
                { when: { field: select_field.id, op: 'absent' }, goto: page2.id }
              ]
            },
            { id: page2.id, fields: [], next: form_end.id },
            { id: page3.id, fields: [] },
            { id: form_end.id, fields: [] }
          ],
          fields: { select_field.id.to_sym => { required: false }, scale_field.id.to_sym => { required: false } }
        })
      end

      example 'Returns the options of each question with their ids and keys, for the logic', document: false do
        do_request(public_fields: true)

        assert_status 200
        options = json_response_body[:included].select { |included| included[:type] == 'custom_field_option' }
        expect(options.to_h { |option| [option[:id], option.dig(:attributes, :key)] }).to include(cat.id => 'cat', dog.id => 'dog')
      end

      example 'Returns the logic of a rating question', document: false do
        rating_field = create(:custom_field_rating, resource: custom_form, key: 'rating_field', maximum: 5)
        rating_field.insert_at(2)
        rating_jumps = [jump(rating_field, :none_of, [4], goto: 'end'), jump(rating_field, :eq, 4, goto: page3)]
        store_field_logic(page1, { 'jumps' => rating_jumps })
        do_request(public_fields: true)

        assert_status 200
        expect(logic_of(page1)).to eq({ 'jumps' => rating_jumps })
      end

      context 'when user fields are asked in the form' do
        let!(:user_field) { create(:custom_field_select, :for_registration, :with_options, key: 'user_select_field', enabled: true) }

        before do
          permission = phase.permissions.find_by(action: 'posting_idea')
          permission.update!(permitted_by: 'users', user_fields_in_form: true, custom_fields_behavior: 'custom', user_data_collection: 'all_data')
          create(:permissions_custom_field, custom_field: user_field, permission: permission)
        end

        example 'Returns the stored logic and the same user fields page id on every request', document: false do
          do_request(public_fields: true)

          assert_status 200
          keys = response_data.map { |data| data.dig(:attributes, :key) }
          expect(keys.last(3)).to eq %w[user_page u_user_select_field form_end]
          user_page_id = response_data[-3][:id]

          expect(logic_of(page1)).to eq({ 'jumps' => page1_jumps })
          expect(logic_of(page2)).to eq({ 'next' => 'end' })
          expect(form_end.reload.id).not_to eq user_page_id

          do_request(public_fields: true)
          expect(response_data[-3][:id]).to eq user_page_id
        end
      end
    end

    context 'when admin' do
      before { admin_header_token }

      example 'Returns the stored logic, including the jumps on disabled fields', document: false do
        do_request

        assert_status 200
        expect(json_response_body).not_to have_key(:meta)
        expect(data_for(disabled_field)).to be_present
        expect(logic_of(page2)).to eq(page2_logic)
      end

      example 'Leaves out the user fields page and keeps jumps to the end page when user fields are asked in the form', document: false do
        user_field = create(:custom_field_select, :for_registration, :with_options, key: 'user_select_field', enabled: true)
        permission = phase.permissions.find_by(action: 'posting_idea')
        permission.update!(permitted_by: 'users', user_fields_in_form: true, custom_fields_behavior: 'custom', user_data_collection: 'all_data')
        create(:permissions_custom_field, custom_field: user_field, permission: permission)

        do_request

        assert_status 200
        expect(response_data.map { |data| data.dig(:attributes, :key) }).not_to include('user_page', 'u_user_select_field')
        expect(logic_of(page2)).to eq(page2_logic)
      end

      example 'Remaps the field, option and page ids of the copied logic and keeps linear scale values', document: false do
        do_request(copy: true)

        assert_status 200
        expect(response_data.pluck(:id) & custom_form.custom_fields.ids).to be_empty
        new_ids = custom_form.custom_fields.order(:ordering).map(&:id).zip(response_data.pluck(:id)).to_h
        copied_select = response_data[1]
        copied_cat_id = json_response_body[:included]
          .select { |included| included[:type] == 'custom_field_option' }
          .find { |option| option.dig(:attributes, :key) == 'cat' && copied_select.dig(:relationships, :options, :data).pluck(:id).include?(option[:id]) }
          .fetch(:id)

        expect(CustomFieldOption.exists?(copied_cat_id)).to be(false)
        copied_select_id = new_ids[select_field.id]
        copied_scale_id = new_ids[scale_field.id]
        expect(response_data[0].dig(:attributes, :logic).deep_stringify_keys).to eq({ 'jumps' => [
          { 'when' => { 'field' => copied_select_id, 'op' => 'none_of', 'value' => [copied_cat_id] }, 'goto' => 'end' },
          { 'when' => { 'field' => copied_scale_id, 'op' => 'eq', 'value' => 2 }, 'goto' => 'end' },
          { 'when' => { 'field' => copied_select_id, 'op' => 'one_of', 'value' => [copied_cat_id] }, 'goto' => new_ids[page3.id] },
          { 'when' => { 'field' => copied_scale_id, 'op' => 'absent' }, 'goto' => new_ids[page3.id] },
          { 'when' => { 'field' => copied_select_id, 'op' => 'absent' }, 'goto' => new_ids[page2.id] }
        ] })
        expect(response_data[3].dig(:attributes, :logic).deep_stringify_keys['next']).to eq 'end'
        expect(page1.reload.logic['jumps'].second['when']['value']).to eq 2
      end
    end
  end
end
