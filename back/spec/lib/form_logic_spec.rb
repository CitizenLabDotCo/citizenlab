# frozen_string_literal: true

require 'rails_helper'

RSpec.describe FormLogic do
  let(:form) { create(:custom_form) }
  let!(:page1) { create(:custom_field_page, resource: form, key: 'page1') }
  let!(:colour) { create(:custom_field_select, resource: form, key: 'colour', required: true) }
  let!(:red) { create(:custom_field_option, custom_field: colour, key: 'red') }
  let!(:blue) { create(:custom_field_option, custom_field: colour, key: 'blue') }
  let!(:page2) { create(:custom_field_page, resource: form, key: 'page2') }
  let!(:why) { create(:custom_field_text, resource: form, key: 'why') }
  let!(:page3) { create(:custom_field_page, resource: form, key: 'page3') }
  let!(:end_page) { create(:custom_field_form_end_page, resource: form) }
  let(:fields) { form.custom_fields.order(:ordering).to_a }

  before do
    colour.update!(logic: { 'rules' => [{ 'if' => red.id, 'goto_page_id' => page3.id }, { 'if' => 'no_answer', 'goto_page_id' => end_page.id }] })
  end

  describe '.compile' do
    it 'compiles custom field records, with answer keys and field ids' do
      expect(described_class.compile(fields)).to eq(
        'pages' => [
          {
            'id' => page1.id,
            'fields' => [colour.id],
            'jumps' => [
              { 'when' => { 'field' => colour.id, 'op' => 'absent' }, 'goto' => end_page.id },
              { 'when' => { 'field' => colour.id, 'op' => 'one_of', 'value' => ['red'] }, 'goto' => page3.id }
            ]
          },
          { 'id' => page2.id, 'fields' => [why.id] },
          { 'id' => page3.id, 'fields' => [] },
          { 'id' => end_page.id, 'fields' => [] }
        ],
        'fields' => { colour.id => { 'required' => true }, why.id => { 'required' => false } }
      )
    end

    it 'accepts engine fields as well as records' do
      engine_fields = fields.map { |field| FormLogic::Field.from_custom_field(field) }

      expect(described_class.compile(engine_fields)).to eq(described_class.compile(fields))
    end
  end

  describe 'the logic of a saved form' do
    let(:rows_logic) { { page2.id => { 'next' => end_page.id } } }

    before { FormLogic::Store.sync_from_stored!(form) }

    it 'runs the stored logic and reports nothing while the rows match it' do
      expect(ErrorReporter).not_to receive(:report_msg)
      expect(ErrorReporter).not_to receive(:report)

      expect(described_class.walk(fields, colour.id => 'red').path).to eq([page1.id, page3.id, end_page.id])
    end

    it 'reports rows that differ from the stored logic, and still runs the stored logic' do
      FormLogic::Store.write!(form, fields, rows_logic)
      expect(ErrorReporter).to receive(:report_msg).with(
        'Survey logic rows differ from the stored logic',
        hash_including(extra: hash_including(custom_form_id: form.id), fingerprint: ['form_logic_rows_differ', form.id])
      )

      expect(described_class.walk(fields, colour.id => 'blue').path).to eq([page1.id, page2.id, page3.id, end_page.id])
    end

    it 'runs the rows when they are the source' do
      stub_const('FormLogic::READ_FROM_ROWS', true)
      FormLogic::Store.write!(form, fields, rows_logic)
      allow(ErrorReporter).to receive(:report_msg)

      expect(described_class.walk(fields, colour.id => 'blue').path).to eq([page1.id, page2.id, end_page.id])
    end

    it 'runs the stored logic when the rows cannot be read' do
      allow(FormLogic::Store).to receive(:read).and_raise(ActiveRecord::StatementInvalid, 'no table')
      expect(ErrorReporter).to receive(:report).with(an_instance_of(ActiveRecord::StatementInvalid), extra: { custom_form_id: form.id })

      expect(described_class.walk(fields, colour.id => 'red').path).to eq([page1.id, page3.id, end_page.id])
    end

    it 'does not read rows for fields of no saved form' do
      engine_fields = fields.map { |field| FormLogic::Field.from_custom_field(field).tap { |f| f.form_id = nil } }
      expect(FormLogic::Store).not_to receive(:read)

      expect(described_class.walk(engine_fields, colour.id => 'red').path).to eq([page1.id, page3.id, end_page.id])
    end
  end

  describe '.walk' do
    it 'walks the form for answers keyed by field id' do
      expect(described_class.walk(fields, colour.id => 'red').path).to eq([page1.id, page3.id, end_page.id])
      expect(described_class.walk(fields, colour.id => 'blue', why.id => 'x').to_h).to eq(
        'path' => [page1.id, page2.id, page3.id, end_page.id],
        'visible_ids' => [colour.id, why.id],
        'required_ids' => [colour.id],
        'answers' => { colour.id => 'blue', why.id => 'x' }
      )
      expect(described_class.walk(fields, {}).path).to eq([page1.id, end_page.id])
    end
  end

  describe '.normalize' do
    it 'reports what it changed' do
      page2.update_column(:logic, { 'next_page_id' => page1.id })

      expect(described_class.normalize(fields).report).to eq(
        [{ field_id: page2.id, reason: :target_not_forward, rule: { 'next_page_id' => page1.id } }]
      )
    end
  end
end
