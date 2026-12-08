# frozen_string_literal: true

require 'rails_helper'

RSpec.describe FormLogic::Store do
  let(:form) { create(:custom_form) }
  let!(:page1) { create(:custom_field_page, resource: form, key: 'page1') }
  let!(:often) { create(:custom_field_select, resource: form, key: 'often') }
  let!(:never) { create(:custom_field_option, custom_field: often, key: 'never') }
  let!(:monthly) { create(:custom_field_option, custom_field: often, key: 'monthly') }
  let!(:daily) { create(:custom_field_option, custom_field: often, key: 'daily') }
  let!(:page2) { create(:custom_field_page, resource: form, key: 'page2') }
  let!(:satisfied) { create(:custom_field_linear_scale, resource: form, key: 'satisfied', maximum: 5) }
  let!(:page3) { create(:custom_field_page, resource: form, key: 'page3') }
  let!(:page4) { create(:custom_field_page, resource: form, key: 'page4') }
  let!(:end_page) { create(:custom_field_form_end_page, resource: form) }

  def rows
    FormLogicRule.where(form_id: form.id).includes(conditions: :condition_options).order(:jump_from_page_id, :field_id, :position).map do |rule|
      {
        owner: rule.jump_from_page_id || rule.field_id, action: rule.action, position: rule.position, match: rule.match,
        target: rule.target_end ? :end : rule.target_page_id,
        conditions: rule.conditions.map do |condition|
          [condition.source_field_id, condition.operator, condition.value, condition.condition_options.map(&:option_id).sort].compact
        end
      }
    end
  end

  describe '.write!' do
    let(:fields) { form.custom_fields.order(:ordering).to_a }

    it "stores a page's jumps in order, with the page default last" do
      described_class.write!(form, fields, page1.id => {
        'jumps' => [
          jump(often, :one_of, [never.id], goto: page4),
          jump(often, :none_of, [never.id, monthly.id], goto: page3),
          jump(often, :absent, goto: page2)
        ],
        'next' => page3.id
      })

      expect(rows).to eq([
        { owner: page1.id, action: 'jump', position: 0, match: 'all', target: page4.id, conditions: [[often.id, 'one_of', [never.id]]] },
        { owner: page1.id, action: 'jump', position: 1, match: 'all', target: page3.id, conditions: [[often.id, 'none_of', [monthly.id, never.id].sort]] },
        { owner: page1.id, action: 'jump', position: 2, match: 'all', target: page2.id, conditions: [[often.id, 'absent', []]] },
        { owner: page1.id, action: 'jump', position: 3, match: 'all', target: page3.id, conditions: [] }
      ])
    end

    it 'stores scale values as literals' do
      described_class.write!(form, fields, page2.id => { 'jumps' => [jump(satisfied, :eq, 1, goto: page4)] })

      expect(rows).to eq([{ owner: page2.id, action: 'jump', position: 0, match: 'all', target: page4.id, conditions: [[satisfied.id, 'eq', 1, []]] }])
    end

    it 'stores the end page, and a target the walk cannot go to, as the end, and a missing target as the next page' do
      described_class.write!(form, fields, page1.id => {
        'jumps' => [
          jump(often, :one_of, [never.id], goto: SecureRandom.uuid),
          jump(often, :one_of, [monthly.id], goto: page1),
          jump(often, :one_of, [daily.id], goto: end_page),
          { 'when' => { 'field' => often.id, 'op' => 'present' }, 'goto' => nil }
        ]
      })

      expect(rows.map { |row| row[:target] }).to eq([:end, :end, :end, page2.id])
    end

    it 'keeps the jumps of a disabled question' do
      often.update_column(:enabled, false)

      described_class.write!(form, fields, page1.id => { 'jumps' => [jump(often, :one_of, [never.id], goto: page3)] })

      expect(rows.size).to eq(1)
    end

    it 'replaces the rows the form had' do
      described_class.write!(form, fields, page1.id => { 'jumps' => [jump(often, :one_of, [never.id], goto: page3)] })

      described_class.write!(form, fields, {})

      expect(rows).to be_empty
    end
  end

  describe '.read' do
    let(:fields) { form.custom_fields.order(:ordering).to_a }

    it 'gives the jumps of each page in order, with the page default as next' do
      logic = { page1.id => { 'jumps' => [jump(often, :one_of, [monthly.id], goto: page3), jump(often, :absent, goto: page4)], 'next' => page4.id } }
      described_class.write!(form, fields, logic)

      expect(described_class.read(form)).to eq(logic)
    end

    it 'gives a jump to the end page, also one stored before the end page counted as the end, as the end' do
      described_class.write!(form, fields, page1.id => { 'next' => end_page.id })
      expect(described_class.read(form)).to eq(page1.id => { 'next' => 'end' })

      FormLogicRule.where(form_id: form.id).update_all(target_end: false, target_page_id: end_page.id)
      expect(described_class.read(form)).to eq(page1.id => { 'next' => 'end' })
    end
  end

  describe '.write_field!' do
    it "replaces the field's logic and keeps the logic of the other fields" do
      page2.update!(logic: { 'next' => page4.id })

      page1.update!(logic: { 'jumps' => [jump(often, :one_of, [never.id], goto: page3)] })
      page1.update!(logic: { 'next' => page3.id })

      expect(described_class.read(form)).to eq(page1.id => { 'next' => page3.id }, page2.id => { 'next' => page4.id })
    end

    it "removes the field's logic when it is assigned none" do
      page1.update!(logic: { 'next' => page3.id })

      page1.update!(logic: {})

      expect(described_class.read(form)).to eq({})
    end

    it "reads the form's logic once, not once per field" do
      page1.logic = { 'next' => page3.id }

      expect(described_class).to receive(:read).once.and_call_original
      described_class.write_field!(page1)
    end
  end

  describe '.write! and .read' do
    let(:fields) { form.custom_fields.order(:ordering).to_a }

    it 'round-trips display and required_if rules with all, any and several rules' do
      logic = {
        satisfied.id => {
          'display' => { 'any' => [
            { 'all' => [{ 'field' => often.id, 'op' => 'one_of', 'value' => [never.id, monthly.id] }, { 'field' => often.id, 'op' => 'present' }] },
            { 'field' => often.id, 'op' => 'absent' }
          ] },
          'required_if' => { 'any' => [{ 'field' => often.id, 'op' => 'one_of', 'value' => [daily.id] }, { 'field' => often.id, 'op' => 'absent' }] }
        }
      }

      described_class.write!(form, fields, logic)

      expect(rows.map { |row| row.slice(:action, :position, :match) }).to contain_exactly(
        { action: 'display', position: 0, match: 'all' },
        { action: 'display', position: 1, match: 'all' },
        { action: 'required_if', position: 0, match: 'any' }
      )
      expect(described_class.read(form)).to eq(logic)
    end

    it 'round-trips a page display rule next to the page jumps, owned by the page as a field' do
      logic = {
        page2.id => { 'jumps' => [{ 'when' => { 'field' => satisfied.id, 'op' => 'eq', 'value' => 5 }, 'goto' => page4.id }] },
        page3.id => {
          'display' => { 'any' => [{ 'field' => often.id, 'op' => 'one_of', 'value' => [never.id] }, { 'field' => satisfied.id, 'op' => 'lte', 'value' => 2 }] },
          'next' => FormLogic::END_TARGET
        }
      }

      described_class.write!(form, fields, logic)

      expect(rows.map { |row| row.slice(:owner, :action, :match) }).to contain_exactly(
        { owner: page2.id, action: 'jump', match: 'all' },
        { owner: page3.id, action: 'jump', match: 'all' },
        { owner: page3.id, action: 'display', match: 'any' }
      )
      expect(FormLogicRule.find_by(action: 'display')).to have_attributes(jump_from_page_id: nil, field_id: page3.id)
      expect(described_class.read(form)).to eq(logic)
    end

    it 'drops a rule on a question that is not in the form, and an option list without known options' do
      logic = { page1.id => { 'jumps' => [
        { 'when' => { 'field' => SecureRandom.uuid, 'op' => 'present' }, 'goto' => page3.id },
        { 'when' => { 'field' => often.id, 'op' => 'one_of', 'value' => [SecureRandom.uuid] }, 'goto' => page3.id },
        { 'when' => { 'field' => often.id, 'op' => 'none_of', 'value' => [SecureRandom.uuid] }, 'goto' => page4.id }
      ] } }

      described_class.write!(form, fields, logic)

      expect(described_class.read(form)).to eq(page1.id => { 'jumps' => [{ 'when' => { 'field' => often.id, 'op' => 'present' }, 'goto' => page4.id }] })
    end

    it 'refuses conditions that are not flat' do
      logic = { satisfied.id => { 'display' => { 'not' => { 'field' => often.id, 'op' => 'absent' } } } }

      expect { described_class.write!(form, fields, logic) }.to raise_error(described_class::UnsupportedLogic)
    end
  end

  describe 'deleting what the rows refer to' do
    let(:fields) { form.custom_fields.order(:ordering).to_a }

    def write(jumps)
      described_class.write!(form, fields, page1.id => { 'jumps' => jumps })
    end

    it 'takes a deleted option out of a list' do
      write([{ 'when' => { 'field' => often.id, 'op' => 'one_of', 'value' => [never.id, monthly.id] }, 'goto' => page3.id }])

      never.destroy!

      expect(described_class.read(form)[page1.id]['jumps'].first['when']['value']).to eq([monthly.id])
    end

    it 'drops a rule whose list loses its last option, or a contains_all rule' do
      write([{ 'when' => { 'field' => often.id, 'op' => 'one_of', 'value' => [never.id] }, 'goto' => page3.id }])

      never.destroy!

      expect(described_class.read(form)).to eq({})
    end

    it 'turns an emptied excluding list into any answer' do
      write([{ 'when' => { 'field' => often.id, 'op' => 'none_of', 'value' => [never.id] }, 'goto' => page3.id }])

      never.destroy!

      expect(described_class.read(form)[page1.id]['jumps'].first['when']).to eq('field' => often.id, 'op' => 'present')
    end

    it 'drops a rule that uses a deleted question' do
      write([
        { 'when' => { 'field' => often.id, 'op' => 'present' }, 'goto' => page3.id },
        { 'when' => { 'field' => satisfied.id, 'op' => 'present' }, 'goto' => page4.id }
      ])

      often.destroy!

      expect(described_class.read(form)[page1.id]['jumps']).to eq([{ 'when' => { 'field' => satisfied.id, 'op' => 'present' }, 'goto' => page4.id }])
    end

    it 'takes a deleted question out of an any rule, and keeps the rule' do
      write([{ 'when' => { 'any' => [
        { 'field' => often.id, 'op' => 'present' },
        { 'field' => satisfied.id, 'op' => 'gte', 'value' => 4 }
      ] }, 'goto' => page4.id }])

      often.destroy!

      expect(described_class.read(form)[page1.id]['jumps']).to eq([{ 'when' => { 'field' => satisfied.id, 'op' => 'gte', 'value' => 4 }, 'goto' => page4.id }])
    end

    it 'drops an any rule when only the deleted question is left, or when it asks for no answer' do
      write([
        { 'when' => { 'any' => [{ 'field' => often.id, 'op' => 'present' }, { 'field' => often.id, 'op' => 'one_of', 'value' => [never.id] }] }, 'goto' => page3.id },
        { 'when' => { 'any' => [{ 'field' => often.id, 'op' => 'absent' }, { 'field' => satisfied.id, 'op' => 'present' }] }, 'goto' => page4.id }
      ])

      often.destroy!

      expect(described_class.read(form)).to eq({})
    end

    it 'takes a condition that can no longer match because of a deleted option out of an any rule' do
      write([{ 'when' => { 'any' => [
        { 'field' => often.id, 'op' => 'one_of', 'value' => [never.id] },
        { 'field' => satisfied.id, 'op' => 'present' }
      ] }, 'goto' => page4.id }])

      never.destroy!

      expect(described_class.read(form)[page1.id]['jumps']).to eq([{ 'when' => { 'field' => satisfied.id, 'op' => 'present' }, 'goto' => page4.id }])
    end

    it 'ends the survey instead of jumping to a deleted page' do
      write([{ 'when' => { 'field' => often.id, 'op' => 'present' }, 'goto' => page3.id }])

      page3.destroy!

      expect(described_class.read(form)[page1.id]['jumps'].first['goto']).to eq(FormLogic::END_TARGET)
    end

    it 'drops the rules of a deleted page' do
      write([{ 'when' => { 'field' => often.id, 'op' => 'present' }, 'goto' => page3.id }])

      page1.destroy!

      expect(described_class.read(form)).to eq({})
    end

    it 'deletes the rows with their form' do
      write([{ 'when' => { 'field' => often.id, 'op' => 'one_of', 'value' => [never.id] }, 'goto' => page3.id }])

      form.destroy!

      expect(FormLogicRule.count + FormLogicCondition.count + FormLogicConditionOption.count).to eq(0)
    end
  end
end
