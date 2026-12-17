# frozen_string_literal: true

require 'rails_helper'

RSpec.describe IdeaCustomFields::UpdateAllService do
  describe 'stale form data' do
    let(:phase) { create(:native_survey_phase) }
    let!(:custom_form) { create(:custom_form, participation_context: phase, fields_last_updated_at: 1.hour.ago) }
    let!(:page) { create(:custom_field_page, resource: custom_form) }
    let!(:end_page) { create(:custom_field_form_end_page, resource: custom_form) }
    let(:user) { create(:admin) }

    let(:custom_fields_params) do
      [
        { id: page.id, input_type: 'page', page_layout: 'default', title_multiloc: { 'en' => 'Changed' } },
        { id: end_page.id, input_type: 'page', page_layout: 'default', key: 'form_end', title_multiloc: end_page.title_multiloc }
      ]
    end

    it 'rejects the save when another save committed after the form was loaded' do
      loaded_form = CustomForm.find(custom_form.id)
      opened_at = loaded_form.fields_last_updated_at
      CustomForm.find(custom_form.id).fields_updated!

      result = described_class.new(loaded_form, user, custom_fields: custom_fields_params, fields_last_updated_at: opened_at.iso8601).update_all

      expect(result.errors).to eq({ form: [{ error: 'stale_data' }] })
      expect(page.reload.title_multiloc).not_to eq({ 'en' => 'Changed' })
    end

    it 'saves when no other save committed after the form was loaded' do
      loaded_form = CustomForm.find(custom_form.id)

      result = described_class.new(loaded_form, user, custom_fields: custom_fields_params, fields_last_updated_at: loaded_form.fields_last_updated_at.iso8601).update_all

      expect(result).to be_success
      expect(page.reload.title_multiloc).to eq({ 'en' => 'Changed' })
    end

    it 'adds the given payload to the activity of the form' do
      service = described_class.new(custom_form, user, custom_fields: custom_fields_params, form_save_type: 'manual', activity_payload: { caller: 'compass:test' })

      expect { service.update_all }.to have_enqueued_job(LogActivityJob).with(
        custom_form, 'changed', user, anything, hash_including(payload: hash_including(save_type: 'manual', caller: 'compass:test'))
      )
    end

    it 'locks the form row, so concurrent saves of the form run one after the other' do
      opened_at = custom_form.fields_last_updated_at.iso8601
      expect(custom_form).to receive(:lock!).and_call_original

      result = described_class.new(custom_form, user, custom_fields: custom_fields_params, fields_last_updated_at: opened_at).update_all

      expect(result).to be_success
    end
  end

  describe 'new fields' do
    let(:phase) { create(:native_survey_phase) }
    let!(:custom_form) { create(:custom_form, participation_context: phase) }
    let!(:page) { create(:custom_field_page, resource: custom_form) }
    let!(:end_page) { create(:custom_field_form_end_page, resource: custom_form) }
    let(:user) { create(:admin) }

    def save(new_page_id)
      described_class.new(custom_form, user, custom_fields: [
        { id: page.id, input_type: 'page', page_layout: 'default', title_multiloc: page.title_multiloc, logic: { next: new_page_id } },
        { id: new_page_id, input_type: 'page', page_layout: 'default', title_multiloc: { 'en' => 'New page' } },
        { id: end_page.id, input_type: 'page', page_layout: 'default', key: 'form_end', title_multiloc: end_page.title_multiloc }
      ].map(&:with_indifferent_access)).update_all
    end

    it 'creates a new field with the id it was sent, which logic can point to' do
      new_page_id = SecureRandom.uuid

      result = save(new_page_id)

      expect(result).to be_success
      expect(CustomField.find(new_page_id)).to have_attributes(resource: custom_form, title_multiloc: { 'en' => 'New page' })
      expect(page.reload.logic).to eq({ 'next' => new_page_id })
    end

    it 'rejects the id of a field in another form' do
      other_field = create(:custom_field_page)

      result = save(other_field.id)

      expect(result.errors).to eq({ '1' => { id: [{ error: 'taken' }] } })
      expect(other_field.reload.resource).not_to eq(custom_form)
    end

    it 'rejects an id that is not a uuid' do
      result = save('page-2')

      expect(result.errors).to eq({ '1' => { id: [{ error: 'invalid' }] } })
    end

    it 'rejects an uppercase uuid' do
      result = save(SecureRandom.uuid.upcase)

      expect(result.errors).to eq({ '1' => { id: [{ error: 'invalid' }] } })
    end
  end

  describe 'new options and matrix statements' do
    let(:phase) { create(:native_survey_phase) }
    let!(:custom_form) { create(:custom_form, participation_context: phase) }
    let!(:page) { create(:custom_field_page, resource: custom_form) }
    let!(:select) { create(:custom_field_select, resource: custom_form) }
    let!(:matrix) { create(:custom_field_matrix_linear_scale, resource: custom_form) }
    let!(:end_page) { create(:custom_field_form_end_page, resource: custom_form) }
    let(:user) { create(:admin) }

    def save(option: {}, statement: {})
      described_class.new(custom_form, user, custom_fields: [
        { id: page.id, input_type: 'page', page_layout: 'default', title_multiloc: page.title_multiloc },
        { id: select.id, input_type: 'select', title_multiloc: select.title_multiloc, options: [{ title_multiloc: { 'en' => 'New' }, **option }] },
        {
          id: matrix.id, input_type: 'matrix_linear_scale', title_multiloc: matrix.title_multiloc,
          matrix_statements: [{ title_multiloc: { 'en' => 'New' }, **statement }]
        },
        { id: end_page.id, input_type: 'page', page_layout: 'default', key: 'form_end', title_multiloc: end_page.title_multiloc }
      ].map(&:with_indifferent_access)).update_all
    end

    it 'creates them with the ids they were sent' do
      option_id = SecureRandom.uuid
      statement_id = SecureRandom.uuid

      result = save(option: { id: option_id }, statement: { id: statement_id })

      expect(result).to be_success
      expect(select.reload.options.sole.id).to eq option_id
      expect(matrix.reload.matrix_statements.sole.id).to eq statement_id
    end

    it 'creates them with a new id when they are sent without one' do
      expect(save).to be_success
      expect(select.reload.options.sole.title_multiloc).to eq('en' => 'New')
      expect(matrix.reload.matrix_statements.sole.title_multiloc).to eq('en' => 'New')
    end

    it 'rejects ids that are taken or not a uuid' do
      result = save(option: { id: create(:custom_field_option).id }, statement: { id: 'statement-1' })

      expect(result.errors).to eq({
        '1' => { options: { '0' => { id: [{ error: 'taken' }] } } },
        '2' => { statements: { '0' => { id: [{ error: 'invalid' }] } } }
      })
    end
  end

  describe 'logic rows' do
    let(:phase) { create(:native_survey_phase) }
    let!(:custom_form) { create(:custom_form, participation_context: phase) }
    let!(:page1) { create(:custom_field_page, resource: custom_form) }
    let!(:select) { create(:custom_field_select, :with_options, resource: custom_form) }
    let!(:page2) { create(:custom_field_page, resource: custom_form) }
    let!(:page3) { create(:custom_field_page, resource: custom_form) }
    let!(:end_page) { create(:custom_field_form_end_page, resource: custom_form) }
    let(:user) { create(:admin) }

    def page_params(page, logic = {})
      { id: page.id, input_type: 'page', page_layout: 'default', title_multiloc: page.title_multiloc, key: page.key, logic: logic }
    end

    def select_params(options)
      { id: select.id, input_type: 'select', title_multiloc: select.title_multiloc, options: options }
    end

    def current_options
      select.options.map { |o| { id: o.id, title_multiloc: o.title_multiloc } }
    end

    def save(fields)
      described_class.new(custom_form, user, custom_fields: fields.map(&:with_indifferent_access)).update_all
    end

    it 'writes the saved logic as rows, with new options' do
      option = select.options.first
      new_option_id = SecureRandom.uuid
      result = save([
        page_params(page1, {
          jumps: [
            { when: { all: [{ field: select.id, op: 'one_of', value: [new_option_id] }] }, goto: 'end' },
            { when: { all: [{ field: select.id, op: 'one_of', value: [option.id] }] }, goto: page3.id }
          ],
          next: page2.id
        }),
        select_params([{ id: option.id, title_multiloc: option.title_multiloc }, { id: new_option_id, title_multiloc: { 'en' => 'New' } }]),
        page_params(page2), page_params(page3), page_params(end_page)
      ])

      expect(result).to be_success
      expect(FormLogic::Store.read(custom_form)).to eq(page1.id => {
        'jumps' => [
          { 'when' => { 'all' => [{ 'field' => select.id, 'op' => 'one_of', 'value' => [new_option_id] }] }, 'goto' => 'end' },
          { 'when' => { 'all' => [{ 'field' => select.id, 'op' => 'one_of', 'value' => [option.id] }] }, 'goto' => page3.id }
        ],
        'next' => page2.id
      })
    end

    it 'deletes a page, a question and an option that rows refer to in one save' do
      option = select.options.first
      store_field_logic(page1, { 'jumps' => [jump(select, :one_of, [option.id], goto: page3)] })
      store_field_logic(page2, { 'next' => page3.id })

      result = save([page_params(page1), page_params(page2), page_params(end_page)])

      expect(result).to be_success
      expect(logic_rows(custom_form)).to be_empty
    end

    it "drops a jump on a question that is not on the jump's page, and saves the rest" do
      option = select.options.first
      result = save([
        page_params(page1, { jumps: [{ when: { all: [{ field: select.id, op: 'one_of', value: [option.id] }] }, goto: page3.id }] }),
        select_params(current_options),
        page_params(page2, { jumps: [{ when: { all: [{ field: select.id, op: 'one_of', value: [option.id] }] }, goto: 'end' }], next: page3.id }),
        page_params(page3), page_params(end_page)
      ])

      expect(result).to be_success
      expect(FormLogic::Store.read(custom_form)).to eq(
        page1.id => { 'jumps' => [{ 'when' => { 'all' => [{ 'field' => select.id, 'op' => 'one_of', 'value' => [option.id] }] }, 'goto' => page3.id }] },
        page2.id => { 'next' => page3.id }
      )
    end

    # The builder moves the jumps with the question; this is for a save that doesn't.
    it 'drops the stored jumps of a question moved to another page when the save keeps them on the old page' do
      option = select.options.first
      store_field_logic(page1, { 'jumps' => [jump(select, :one_of, [option.id], goto: page3)] })

      result = save([
        page_params(page1).except(:logic), page_params(page2), select_params(current_options),
        page_params(page3), page_params(end_page)
      ])

      expect(result).to be_success
      expect(FormLogic::Store.read(custom_form)).to eq({})
    end

    it 'keeps the logic of a field sent without logic' do
      store_field_logic(page1, { 'next' => page3.id })
      params = page_params(page1).except(:logic)

      result = save([
        params, select_params(current_options),
        page_params(page2), page_params(page3), page_params(end_page)
      ])

      expect(result).to be_success
      expect(page1.reload.logic).to eq({ 'next' => page3.id })
    end

    it 'writes no rows when the logic is invalid' do
      result = save([
        page_params(page1), select_params(current_options),
        page_params(page2, { next: page1.id }), page_params(page3), page_params(end_page)
      ])

      expect(result).not_to be_success
      expect(logic_rows(custom_form)).to be_empty
    end
  end

  describe 'display conditions' do
    let(:phase) { create(:native_survey_phase) }
    let!(:custom_form) { create(:custom_form, participation_context: phase) }
    let!(:page1) { create(:custom_field_page, resource: custom_form) }
    let!(:select) { create(:custom_field_select, :with_options, resource: custom_form) }
    let!(:text) { create(:custom_field_text, resource: custom_form) }
    let!(:page2) { create(:custom_field_page, resource: custom_form) }
    let!(:end_page) { create(:custom_field_form_end_page, resource: custom_form) }
    let(:user) { create(:admin) }

    before { SettingsService.new.activate_feature!('advanced_survey_logic') }

    def params(field, logic = {})
      { id: field.id, input_type: field.input_type, title_multiloc: field.title_multiloc, key: field.key, logic: logic }
        .tap { |p| p[:page_layout] = 'default' if field.page? }
    end

    def select_params(logic = {}, extra_options: [])
      params(select, logic).merge(options: select.options.map { |o| { id: o.id, title_multiloc: o.title_multiloc } } + extra_options)
    end

    def save(fields)
      described_class.new(custom_form, user, custom_fields: fields.map(&:with_indifferent_access)).update_all
    end

    it 'saves display conditions on a question of any type and on a page, also on a new option' do
      option = select.options.first
      new_option_id = SecureRandom.uuid
      result = save([
        params(page1, { jumps: [{ when: { all: [{ field: select.id, op: 'one_of', value: [option.id] }] }, goto: 'end' }] }),
        select_params(extra_options: [{ id: new_option_id, title_multiloc: { 'en' => 'New' } }]),
        params(text, { display: { all: [{ field: select.id, op: 'one_of', value: [new_option_id] }] } }),
        params(page2, { display: { all: [{ field: text.id, op: 'present' }] } }),
        params(end_page)
      ])

      expect(result).to be_success
      expect(FormLogic::Store.read(custom_form)).to eq(
        page1.id => { 'jumps' => [{ 'when' => { 'all' => [{ 'field' => select.id, 'op' => 'one_of', 'value' => [option.id] }] }, 'goto' => 'end' }] },
        text.id => { 'display' => { 'all' => [{ 'field' => select.id, 'op' => 'one_of', 'value' => [new_option_id] }] } },
        page2.id => { 'display' => { 'all' => [{ 'field' => text.id, 'op' => 'present' }] } }
      )
      expect(text.reload.logic).to eq('display' => { 'all' => [{ 'field' => select.id, 'op' => 'one_of', 'value' => [new_option_id] }] })
    end

    it 'saves a display condition on options that were not ticked on a multiple choice question' do
      multiselect = create(:custom_field_multiselect, :with_options, resource: custom_form)
      condition = { 'all' => [{ 'field' => multiselect.id, 'op' => 'none_of', 'value' => [multiselect.options.first.id] }] }
      multiselect_params = params(multiselect).merge(options: multiselect.options.map { |o| { id: o.id, title_multiloc: o.title_multiloc } })

      result = save([params(page1), select_params, multiselect_params, params(text, { display: condition }), params(page2), params(end_page)])

      expect(result).to be_success
      expect(text.reload.logic).to eq('display' => condition)
    end

    it 'saves a display condition and jumps on a sentiment question' do
      sentiment = create(:custom_field_sentiment_linear_scale, resource: custom_form)
      condition = { 'all' => [{ 'field' => sentiment.id, 'op' => 'one_of', 'value' => [1, 2] }] }
      jumps = [{ 'when' => { 'all' => [{ 'field' => sentiment.id, 'op' => 'one_of', 'value' => [5] }] }, 'goto' => 'end' }]

      result = save([params(page1, { jumps: jumps }), select_params, params(sentiment), params(text, { display: condition }), params(page2), params(end_page)])

      expect(result).to be_success
      expect(page1.reload.logic).to eq('jumps' => jumps)
      expect(text.reload.logic).to eq('display' => condition)
    end

    it 'saves a display condition and jumps comparing a number question' do
      number = create(:custom_field_number, resource: custom_form)
      condition = { 'all' => [{ 'field' => number.id, 'op' => 'gte', 'value' => 18.5 }] }
      jumps = [{ 'when' => { 'all' => [{ 'field' => number.id, 'op' => 'eq', 'value' => 0 }] }, 'goto' => 'end' }]

      result = save([params(page1, { jumps: jumps }), select_params, params(number), params(text, { display: condition }), params(page2), params(end_page)])

      expect(result).to be_success
      expect(page1.reload.logic).to eq('jumps' => jumps)
      expect(text.reload.logic).to eq('display' => condition)
    end

    it 'refuses a comparison on a scale question, which the builder only offers for number questions' do
      scale = create(:custom_field_linear_scale, resource: custom_form, maximum: 5)

      result = save([
        params(page1), select_params, params(scale).merge(maximum: 5),
        params(text, { display: { all: [{ field: scale.id, op: 'gte', value: 3 }] } }),
        params(page2, { display: { all: [{ field: scale.id, op: 'present' }, { field: scale.id, op: 'eq', value: 3 }] } }),
        params(end_page)
      ])

      expect(result.errors).to include(
        '3' => { logic: [{ error: :operator_not_supported, path: 'display.all.0', value: 'gte' }] },
        '4' => { logic: [{ error: :operator_not_supported, path: 'display.all.1', value: 'eq' }] }
      )
      expect(logic_rows(custom_form)).to be_empty
    end

    it 'refuses display conditions the builder cannot show, and saves nothing' do
      result = save([
        params(page1), select_params,
        params(text, { display: { any: [{ field: select.id, op: 'present' }, { field: select.id, op: 'contains_all', value: [select.options.first.id] }] } }),
        params(page2, { display: { all: [{ field: select.id, op: 'contains_other_than', value: [select.options.first.id] }] } }),
        params(end_page)
      ])

      expect(result.errors).to include(
        '2' => { logic: [{ error: :operator_not_supported, path: 'display.any.1', value: 'contains_all' }] },
        '3' => { logic: [{ error: :operator_not_supported, path: 'display.all.0', value: 'contains_other_than' }] }
      )
      expect(logic_rows(custom_form)).to be_empty
    end

    it 'removes a display condition that is no longer sent' do
      store_field_logic(text, { display: { all: [{ field: select.id, op: 'present' }] } })

      result = save([params(page1), select_params, params(text), params(page2), params(end_page)])

      expect(result).to be_success
      expect(logic_rows(custom_form)).to be_empty
    end

    it 'returns what is wrong with a display condition by field index, and saves nothing' do
      result = save([
        params(page1), select_params({ display: { all: [{ field: text.id, op: 'present' }] } }),
        params(text), params(page2), params(end_page)
      ])

      expect(result.errors).to include('1' => { logic: [{ error: :source_after_target, path: 'display.all.0', value: text.id }] })
      expect(logic_rows(custom_form)).to be_empty
    end

    it 'drops display conditions when advanced survey logic is off' do
      store_field_logic(text, { display: { all: [{ field: select.id, op: 'present' }] } })
      SettingsService.new.deactivate_feature!('advanced_survey_logic')

      result = save([params(page1), select_params, params(text, { display: { all: [{ field: select.id, op: 'absent' }] } }), params(page2), params(end_page)])

      expect(result).to be_success
      expect(logic_rows(custom_form)).to be_empty
    end

    it 'drops display conditions in a form of a method without logic' do
      without_logic = ParticipationMethod::NativeSurvey.new(phase)
      allow(without_logic).to receive(:supports_form_logic?).and_return(false)
      allow(ParticipationMethod::NativeSurvey).to receive(:new).and_return(without_logic)

      result = save([params(page1), select_params, params(text, { display: { all: [{ field: select.id, op: 'present' }] } }), params(page2), params(end_page)])

      expect(result).to be_success
      expect(logic_rows(custom_form)).to be_empty
    end
  end

  describe 'performance' do
    let(:phase) { create(:native_survey_phase) }
    let!(:custom_form) { create(:custom_form, participation_context: phase) }
    let(:user) { create(:admin) }

    def field_to_params(field)
      params = {
        id: field.id,
        input_type: field.input_type,
        title_multiloc: field.title_multiloc,
        enabled: field.enabled,
        required: field.required
      }
      params[:page_layout] = 'default' if field.input_type == 'page'
      params[:key] = 'form_end' if field.key == 'form_end'
      if field.options.any?
        params[:options] = field.options.map do |opt|
          { id: opt.id, title_multiloc: opt.title_multiloc }
        end
      end
      params
    end

    it 'does not generate more ordering UPDATEs than expected when reordering fields' do
      page = create(:custom_field_page, resource: custom_form)
      text_fields = create_list(:custom_field, 4, resource: custom_form)
      select_fields = create_list(:custom_field_select, 3, :with_options, resource: custom_form)
      linear_scale = create(:custom_field_linear_scale, resource: custom_form)
      end_page = create(:custom_field_page, resource: custom_form, key: 'form_end')

      reordered_fields = [page] + select_fields + text_fields + [linear_scale, end_page]
      custom_fields_params = reordered_fields.map { |field| field_to_params(field) }

      # Expected: 1 UPDATE for fields + 3 UPDATEs for options (one per select field) = 4.
      expect do
        described_class.new(custom_form, user, custom_fields: custom_fields_params).update_all
      end.not_to exceed_query_limit(4).with(/UPDATE.*ordering/)
    end
  end
end
