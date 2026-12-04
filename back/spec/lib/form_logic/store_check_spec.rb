# frozen_string_literal: true

require 'rails_helper'

RSpec.describe FormLogic::StoreCheck do
  let(:form) { create(:custom_form) }
  let!(:page1) { create(:custom_field_page, resource: form) }
  let!(:select) { create(:custom_field_select, :with_options, resource: form) }
  let!(:page2) { create(:custom_field_page, resource: form) }
  let!(:page3) { create(:custom_field_page, resource: form) }
  let!(:end_page) { create(:custom_field_form_end_page, resource: form) }
  let(:option) { select.options.first }

  before do
    select.update!(logic: { 'rules' => [{ 'if' => option.id, 'goto_page_id' => page3.id }, { 'if' => 'any_other_answer', 'goto_page_id' => end_page.id }] })
    page2.update!(logic: { 'next_page_id' => page3.id })
  end

  it 'finds no difference after a sync' do
    FormLogic::Store.sync_from_stored!(form)

    expect(described_class.diff(form)).to be_nil
  end

  it 'finds rows that are missing' do
    expect(described_class.diff(form)).to include('stored', 'rows')
  end

  it 'finds a jump that goes elsewhere' do
    FormLogic::Store.sync_from_stored!(form)
    FormLogicRule.find_by(target_page_id: page3.id, page_id: page1.id).update!(target_page_id: page2.id)

    expect(described_class.diff(form)).to be_present
  end

  it 'counts every target that ends the walk as the same' do
    page2.update_column(:logic, { 'next_page_id' => SecureRandom.uuid })
    FormLogic::Store.sync_from_stored!(form)

    expect(FormLogicRule.find_by(page_id: page2.id)).to have_attributes(target_end: true)
    expect(described_class.diff(form)).to be_nil
  end
end
