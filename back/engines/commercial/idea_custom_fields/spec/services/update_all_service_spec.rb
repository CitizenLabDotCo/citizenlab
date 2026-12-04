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
        { id: page.id, input_type: 'page', page_layout: 'default', title_multiloc: page.title_multiloc, logic: { next_page_id: new_page_id } },
        { id: new_page_id, input_type: 'page', page_layout: 'default', title_multiloc: { 'en' => 'New page' } },
        { id: end_page.id, input_type: 'page', page_layout: 'default', key: 'form_end', title_multiloc: end_page.title_multiloc }
      ].map(&:with_indifferent_access)).update_all
    end

    it 'creates a new field with the id it was sent, which logic can point to' do
      new_page_id = SecureRandom.uuid

      result = save(new_page_id)

      expect(result).to be_success
      expect(CustomField.find(new_page_id)).to have_attributes(resource: custom_form, title_multiloc: { 'en' => 'New page' })
      expect(page.reload.logic).to eq({ 'next_page_id' => new_page_id })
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

    it 'rejects a temp_id on a field' do
      result = described_class.new(custom_form, user, custom_fields: [
        { id: page.id, input_type: 'page', page_layout: 'default', title_multiloc: page.title_multiloc },
        { temp_id: 'TEMP-ID-PAGE', input_type: 'page', page_layout: 'default', title_multiloc: { 'en' => 'New page' } },
        { id: end_page.id, input_type: 'page', page_layout: 'default', key: 'form_end', title_multiloc: end_page.title_multiloc }
      ].map(&:with_indifferent_access)).update_all

      expect(result.errors).to eq({ '1' => { temp_id: [{ error: 'unsupported' }] } })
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

    def select_params(options, logic)
      { id: select.id, input_type: 'select', title_multiloc: select.title_multiloc, options: options, logic: logic }
    end

    def save(fields)
      described_class.new(custom_form, user, custom_fields: fields.map(&:with_indifferent_access)).update_all
    end

    it 'writes the saved logic as rows, with new options' do
      option = select.options.first
      old_option_ids = select.options.pluck(:id)
      result = save([
        page_params(page1, { next_page_id: page2.id }),
        select_params(
          [{ id: option.id, title_multiloc: option.title_multiloc }, { temp_id: 'TEMP-1', title_multiloc: { 'en' => 'New' } }],
          { rules: [{ if: option.id, goto_page_id: page3.id }, { if: 'TEMP-1', goto_page_id: end_page.id }] }
        ),
        page_params(page2), page_params(page3), page_params(end_page)
      ])

      expect(result).to be_success
      new_option = select.reload.options.where.not(id: old_option_ids).sole
      expect(FormLogic::Store.read(custom_form)).to eq(page1.id => {
        'jumps' => [
          { 'when' => { 'field' => select.id, 'op' => 'one_of', 'value' => [new_option.id] }, 'goto' => end_page.id },
          { 'when' => { 'field' => select.id, 'op' => 'one_of', 'value' => [option.id] }, 'goto' => page3.id }
        ],
        'next' => page2.id
      })
      expect(FormLogic::StoreCheck.diff(custom_form)).to be_nil
    end

    it 'deletes a page, a question and an option that rows refer to in one save' do
      option = select.options.first
      select.update!(logic: { rules: [{ if: option.id, goto_page_id: page3.id }] })
      page2.update!(logic: { next_page_id: page3.id })
      FormLogic::Store.sync_from_stored!(custom_form)

      result = save([page_params(page1), page_params(page2), page_params(end_page)])

      expect(result).to be_success
      expect(FormLogicRule.where(form_id: custom_form.id)).to be_empty
      expect(FormLogic::StoreCheck.diff(custom_form)).to be_nil
    end

    it 'keeps the logic of a field sent without logic' do
      page1.update!(logic: { next_page_id: page3.id })
      params = page_params(page1).except(:logic)

      result = save([
        params, select_params(select.options.map { |o| { id: o.id, title_multiloc: o.title_multiloc } }, {}),
        page_params(page2), page_params(page3), page_params(end_page)
      ])

      expect(result).to be_success
      expect(page1.reload.logic).to eq({ 'next_page_id' => page3.id })
    end

    it 'writes no rows when the logic is invalid' do
      result = save([
        page_params(page1), select_params(select.options.map { |o| { id: o.id, title_multiloc: o.title_multiloc } }, {}),
        page_params(page2, { next_page_id: page1.id }), page_params(page3), page_params(end_page)
      ])

      expect(result).not_to be_success
      expect(FormLogicRule.where(form_id: custom_form.id)).to be_empty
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
      result = save([
        params(page1),
        select_params({ rules: [{ if: option.id, goto_page_id: end_page.id }] }, extra_options: [{ temp_id: 'TEMP-1', title_multiloc: { 'en' => 'New' } }]),
        params(text, { display: { field: select.id, op: 'one_of', value: ['TEMP-1'] } }),
        params(page2, { display: { any: [{ field: text.id, op: 'present' }, { field: select.id, op: 'absent' }] } }),
        params(end_page)
      ])

      expect(result).to be_success
      new_option = select.options.find_by!(title_multiloc: { 'en' => 'New' })
      expect(FormLogic::Store.read(custom_form)).to eq(
        page1.id => { 'jumps' => [{ 'when' => { 'field' => select.id, 'op' => 'one_of', 'value' => [option.id] }, 'goto' => end_page.id }] },
        text.id => { 'display' => { 'field' => select.id, 'op' => 'one_of', 'value' => [new_option.id] } },
        page2.id => { 'display' => { 'any' => [{ 'field' => text.id, 'op' => 'present' }, { 'field' => select.id, 'op' => 'absent' }] } }
      )
      expect(text.reload.logic).to eq('display' => { 'field' => select.id, 'op' => 'one_of', 'value' => [new_option.id] })
    end

    it 'removes a display condition that is no longer sent' do
      text.update!(logic: { display: { field: select.id, op: 'present' } })

      result = save([params(page1), select_params, params(text), params(page2), params(end_page)])

      expect(result).to be_success
      expect(FormLogicRule.where(form_id: custom_form.id)).to be_empty
    end

    it 'returns what is wrong with a display condition by field index, and saves nothing' do
      result = save([
        params(page1), select_params,
        params(text, { display: { field: page2.id, op: 'present' } }),
        params(page2), params(end_page)
      ])

      expect(result.errors).to include('2' => { logic: [{ error: :source_is_page, path: 'display', value: page2.id }] })
      expect(FormLogicRule.where(form_id: custom_form.id)).to be_empty
    end

    it 'drops display conditions in a form of a method without logic' do
      without_logic = ParticipationMethod::NativeSurvey.new(phase)
      allow(without_logic).to receive(:supports_form_logic?).and_return(false)
      allow(ParticipationMethod::NativeSurvey).to receive(:new).and_return(without_logic)

      result = save([params(page1), select_params, params(text, { display: { field: select.id, op: 'present' } }), params(page2), params(end_page)])

      expect(result).to be_success
      expect(FormLogicRule.where(form_id: custom_form.id)).to be_empty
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
