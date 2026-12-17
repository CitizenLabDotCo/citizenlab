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
    store_field_logic(page1, { 'jumps' => [jump(colour, :absent, goto: end_page), jump(colour, :one_of, [red.id], goto: page3)] })
  end

  describe '.walker' do
    it 'walks custom field records, with their pages, resolved targets and option keys looked up' do
      walker = described_class.walker(fields)

      expect(walker.pages.map { |page| [page.id, page.question_ids, page.next_target] }).to eq([
        [page1.id, [colour.id], nil], [page2.id, [why.id], nil], [page3.id, [], nil], [end_page.id, [], nil]
      ])
      expect(walker.pages.first.jumps.pluck('goto')).to eq([end_page.id, page3.id])
      expect(walker.matching_jump(walker.pages.first.jumps, colour.id => 'red')['goto']).to eq(page3.id)
    end

    it 'accepts engine fields as well as records' do
      engine_fields = fields.map { |field| FormLogic::Field.from_custom_field(field) }

      expect(described_class.walker(engine_fields).walk(colour.id => 'red').to_h).to eq(described_class.walker(fields).walk(colour.id => 'red').to_h)
    end
  end

  describe 'the logic of a saved form' do
    it 'is read from the rows' do
      FormLogic::Store.write!(form, fields, { page2.id => { 'next' => end_page.id } })

      expect(described_class.walker(fields).walk(colour.id => 'blue').path).to eq([page1.id, page2.id, end_page.id])
    end

    it 'is read from the rows only, not also through each record' do
      fields.each { |field| expect(field).not_to receive(:logic) }

      described_class.walker(fields)
    end

    it 'is not read from the rows for fields of no saved form' do
      engine_fields = fields.map { |field| FormLogic::Field.from_custom_field(field).tap { |f| f.form_id = nil } }
      expect(FormLogic::Store).not_to receive(:read)

      expect(described_class.walker(engine_fields).walk(colour.id => 'red').path).to eq([page1.id, page3.id, end_page.id])
    end
  end

  describe 'walking' do
    it 'walks the form for answers keyed by field id' do
      expect(described_class.walker(fields).walk(colour.id => 'red').path).to eq([page1.id, page3.id, end_page.id])
      expect(described_class.walker(fields).walk(colour.id => 'blue', why.id => 'x').to_h).to eq(
        'path' => [page1.id, page2.id, page3.id, end_page.id],
        'visible_ids' => [colour.id, why.id],
        'required_ids' => [colour.id],
        'answers' => { colour.id => 'blue', why.id => 'x' }
      )
      expect(described_class.walker(fields).walk({}).path).to eq([page1.id, end_page.id])
    end
  end
end
