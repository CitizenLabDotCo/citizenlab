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
    FormLogicRule.where(form_id: form.id).includes(conditions: :condition_options).order(:page_id, :field_id, :position).map do |rule|
      {
        owner: rule.page_id || rule.field_id, action: rule.action, position: rule.position, match: rule.match,
        target: rule.target_end ? :end : rule.target_page_id,
        conditions: rule.conditions.map do |condition|
          [condition.source_field_id, condition.operator, condition.value, condition.condition_options.map(&:option_id).sort].compact
        end
      }
    end
  end

  # Option lists are sets: rows keep them in option order.
  def sorted_lists(logic)
    case logic
    when Hash then logic.to_h { |key, value| [key, key == 'value' && value.is_a?(Array) ? value.sort_by(&:to_s) : sorted_lists(value)] }
    when Array then logic.map { |value| sorted_lists(value) }
    else logic
    end
  end

  def stored_engine_logic
    sorted_lists(FormLogic.normalize(described_class.stored_fields(form)).logic)
  end

  # Only `custom_fields.logic`, as a release before the rows wrote it.
  def write_column(field, logic)
    CustomField.where(id: field.id).update_all(['logic = CAST(? AS jsonb)', logic.to_json])
  end

  describe '.sync_from_stored!' do
    it 'stores the rules of a question as jumps of its page, farthest target first, with the page default last' do
      often.update!(logic: { 'rules' => [
        { 'if' => monthly.id, 'goto_page_id' => page3.id },
        { 'if' => never.id, 'goto_page_id' => end_page.id },
        { 'if' => 'any_other_answer', 'goto_page_id' => page4.id },
        { 'if' => 'no_answer', 'goto_page_id' => page2.id }
      ] })
      page1.update!(logic: { 'next_page_id' => page3.id })

      described_class.sync_from_stored!(form)

      expect(rows).to contain_exactly(
        { owner: page1.id, action: 'jump', position: 0, match: 'all', target: end_page.id, conditions: [[often.id, 'one_of', [never.id]]] },
        { owner: page1.id, action: 'jump', position: 1, match: 'all', target: page4.id, conditions: [[often.id, 'none_of', [monthly.id, never.id].sort]] },
        { owner: page1.id, action: 'jump', position: 2, match: 'all', target: page3.id, conditions: [[often.id, 'one_of', [monthly.id]]] },
        { owner: page1.id, action: 'jump', position: 3, match: 'all', target: page2.id, conditions: [[often.id, 'absent', []]] },
        { owner: page1.id, action: 'jump', position: 4, match: 'all', target: page3.id, conditions: [] }
      )
      expect(sorted_lists(described_class.read(form))).to eq(stored_engine_logic)
    end

    it 'stores scale values as literals' do
      satisfied.update!(logic: { 'rules' => [
        { 'if' => 1, 'goto_page_id' => page4.id },
        { 'if' => 'any_other_answer', 'goto_page_id' => page3.id }
      ] })

      described_class.sync_from_stored!(form)

      expect(rows).to contain_exactly(
        { owner: page2.id, action: 'jump', position: 0, match: 'all', target: page4.id, conditions: [[satisfied.id, 'eq', 1, []]] },
        { owner: page2.id, action: 'jump', position: 1, match: 'all', target: page3.id, conditions: [[satisfied.id, 'none_of', [1], []]] }
      )
      expect(sorted_lists(described_class.read(form))).to eq(stored_engine_logic)
    end

    it 'stores legacy multiselect rules with the multiple choice operators' do
      topics = create(:custom_field_multiselect, resource: form, key: 'topics', created_at: Time.utc(2025, 6, 1))
      topics.insert_at(page3.reload.ordering + 1)
      playground = create(:custom_field_option, custom_field: topics, key: 'playground')
      create(:custom_field_option, custom_field: topics, key: 'paths')
      write_column(topics, { 'rules' => [
        { 'if' => playground.id, 'goto_page_id' => page4.id },
        { 'if' => 'any_other_answer', 'goto_page_id' => end_page.id }
      ] })

      described_class.sync_from_stored!(form)

      expect(rows.map { |row| row[:conditions] }).to eq([
        [[topics.id, 'contains_other_than', [playground.id]]],
        [[topics.id, 'contains_any', [playground.id]]]
      ])
      expect(sorted_lists(described_class.read(form))).to eq(stored_engine_logic)
    end

    it 'stores a target the walk cannot go to as the end, and a missing target as the next page' do
      write_column(often, { 'rules' => [
        { 'if' => never.id, 'goto_page_id' => SecureRandom.uuid },
        { 'if' => monthly.id, 'goto_page_id' => page1.id },
        { 'if' => daily.id, 'goto_page_id' => nil }
      ] })
      write_column(page3, { 'next_page_id' => 'form_end' })

      described_class.sync_from_stored!(form)

      expect(rows.map { |row| [row[:owner], row[:target]] }).to contain_exactly(
        [page1.id, :end], [page1.id, :end], [page1.id, page2.id], [page3.id, :end]
      )
    end

    it 'keeps the rules of a disabled question' do
      often.update!(logic: { 'rules' => [{ 'if' => never.id, 'goto_page_id' => page3.id }] })
      often.update_column(:enabled, false)

      described_class.sync_from_stored!(form)

      expect(rows.size).to eq(1)
    end

    it 'replaces the rows the form had' do
      often.update!(logic: { 'rules' => [{ 'if' => never.id, 'goto_page_id' => page3.id }] })
      described_class.sync_from_stored!(form)
      often.update!(logic: {})

      described_class.sync_from_stored!(form)

      expect(rows).to be_empty
    end

    it 'returns what the normalizer dropped' do
      write_column(often, { 'rules' => [{ 'if' => SecureRandom.uuid, 'goto_page_id' => page3.id }] })

      expect(described_class.sync_from_stored!(form)).to match([hash_including(field_id: often.id, reason: :unknown_option)])
      expect(rows).to be_empty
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
          'next' => end_page.id
        }
      }

      described_class.write!(form, fields, logic)

      expect(rows.map { |row| row.slice(:owner, :action, :match) }).to contain_exactly(
        { owner: page2.id, action: 'jump', match: 'all' },
        { owner: page3.id, action: 'jump', match: 'all' },
        { owner: page3.id, action: 'display', match: 'any' }
      )
      expect(FormLogicRule.find_by(action: 'display')).to have_attributes(page_id: nil, field_id: page3.id)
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

  describe '.v1' do
    it 'reads the rows in the v1 shape, with any other answer as the answers that have a rule of their own' do
      often.update!(logic: { 'rules' => [
        { 'if' => monthly.id, 'goto_page_id' => page3.id },
        { 'if' => 'any_other_answer', 'goto_page_id' => page4.id },
        { 'if' => 'no_answer', 'goto_page_id' => end_page.id }
      ] })
      satisfied.update!(logic: { 'rules' => [{ 'if' => 2, 'goto_page_id' => page4.id }] })
      page3.update!(logic: { 'next_page_id' => end_page.id })

      v1 = described_class.v1(form)

      expect(v1.keys).to contain_exactly(often.id, satisfied.id, page3.id)
      expect(v1[often.id]['rules']).to contain_exactly(
        { 'if' => monthly.id, 'goto_page_id' => page3.id },
        { 'if' => 'any_other_answer', 'goto_page_id' => page4.id },
        { 'if' => 'no_answer', 'goto_page_id' => end_page.id }
      )
      expect(v1[satisfied.id]).to eq({ 'rules' => [{ 'if' => 2, 'goto_page_id' => page4.id }] })
      expect(v1[page3.id]).to eq({ 'next_page_id' => end_page.id })
    end

    it 'tells a jump to the end as a jump to the end page' do
      described_class.write!(form, form.custom_fields.order(:ordering).to_a, page1.id => { 'next' => FormLogic::END_TARGET })

      expect(described_class.v1(form)).to eq(page1.id => { 'next_page_id' => end_page.id })
    end

    it 'leaves out rules v1 cannot tell' do
      described_class.write!(form, form.custom_fields.order(:ordering).to_a, {
        page1.id => { 'jumps' => [{ 'when' => { 'all' => [{ 'field' => often.id, 'op' => 'present' }, { 'field' => often.id, 'op' => 'one_of', 'value' => [never.id] }] }, 'goto' => page3.id }] },
        satisfied.id => { 'required_if' => { 'field' => often.id, 'op' => 'present' } }
      })

      expect(described_class.v1(form)).to eq({})
    end

    it 'gives display conditions of questions and pages in the engine format, next to their jumps' do
      display = { 'field' => often.id, 'op' => 'one_of', 'value' => [never.id] }
      described_class.write!(form, form.custom_fields.order(:ordering).to_a, {
        page2.id => { 'next' => page4.id, 'display' => display },
        satisfied.id => { 'display' => { 'any' => [display, { 'field' => often.id, 'op' => 'absent' }] } }
      })

      expect(described_class.v1(form)).to eq(
        page2.id => { 'next_page_id' => page4.id, 'display' => display },
        satisfied.id => { 'display' => { 'any' => [display, { 'field' => often.id, 'op' => 'absent' }] } }
      )
    end
  end

  describe '.write!' do
    it 'writes the rows in the v1 shape to custom_fields.logic' do
      often.update!(logic: { 'rules' => [{ 'if' => never.id, 'goto_page_id' => page3.id }] })

      expect(stored_logic_column(often)).to eq({ 'rules' => [{ 'if' => never.id, 'goto_page_id' => page3.id }] })
      expect(stored_logic_column(page1)).to eq({})
    end

    it 'leaves display conditions out of custom_fields.logic' do
      page2.update!(logic: { 'next_page_id' => page4.id, 'display' => { 'field' => often.id, 'op' => 'present' } })

      expect(stored_logic_column(page2)).to eq({ 'next_page_id' => page4.id })
      expect(FormLogic::StoreCheck.diff(form)).to be_nil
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
