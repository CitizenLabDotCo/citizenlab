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
    jumps = FormLogicJump.where(form_id: form.id).includes(conditions: :condition_options).order(:page_id, :position).map do |jump|
      {
        owner: jump.page_id, action: 'jump', position: jump.position, match: jump.match,
        target: jump.target_end ? :end : jump.target_page_id, conditions: row_conditions(jump)
      }
    end
    next_pages = FormLogicNextPage.where(form_id: form.id).order(:page_id).map do |next_page|
      { owner: next_page.page_id, action: 'next', target: next_page.target_end ? :end : next_page.target_page_id }
    end
    field_rules = FormLogicFieldRule.where(form_id: form.id).includes(conditions: :condition_options).order(:field_id, :action).map do |rule|
      { owner: rule.field_id, action: rule.action, match: rule.match, conditions: row_conditions(rule) }
    end
    jumps + next_pages + field_rules
  end

  def row_conditions(rule)
    rule.conditions.map do |condition|
      [condition.source_field_id, condition.operator, condition.value, condition.condition_options.map(&:option_id).sort].compact
    end
  end

  describe '.write!' do
    let(:fields) { form.custom_fields.order(:ordering).to_a }

    it "stores a page's jumps in order, and its next page on its own" do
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
        { owner: page1.id, action: 'next', target: page3.id }
      ])
    end

    it 'stores a next page without a target as the page after it, and one to the end page as the end' do
      described_class.write!(form, fields, page1.id => { 'next' => nil }, page2.id => { 'next' => end_page.id })

      expect(rows).to contain_exactly({ owner: page1.id, action: 'next', target: page2.id }, { owner: page2.id, action: 'next', target: :end })
    end

    it 'allows one next page per page' do
      described_class.write!(form, fields, page1.id => { 'next' => page3.id })

      expect { FormLogicNextPage.create!(form: form, page: page1, target_end: true) }.to raise_error(ActiveRecord::RecordNotUnique)
    end

    it 'stores scale values as literals' do
      described_class.write!(form, fields, page2.id => { 'jumps' => [jump(satisfied, :one_of, [1], goto: page4)] })

      expect(rows).to eq([{ owner: page2.id, action: 'jump', position: 0, match: 'all', target: page4.id, conditions: [[satisfied.id, 'one_of', [1], []]] }])
    end

    it 'stores the end page, and a target the walk cannot go to, as the end, and a missing target as the next page' do
      described_class.write!(form, fields, page1.id => {
        'jumps' => [
          jump(often, :one_of, [never.id], goto: SecureRandom.uuid),
          jump(often, :one_of, [monthly.id], goto: page1),
          jump(often, :one_of, [daily.id], goto: end_page),
          { 'when' => { 'all' => [{ 'field' => often.id, 'op' => 'present' }] }, 'goto' => nil }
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

      FormLogicNextPage.where(form_id: form.id).update_all(target_end: false, target_page_id: end_page.id)
      expect(described_class.read(form)).to eq(page1.id => { 'next' => 'end' })
    end
  end

  describe '.any?' do
    let(:fields) { form.custom_fields.order(:ordering).to_a }

    it 'is false without logic, and true with only a jump, only a next page or only a field rule' do
      expect(described_class.any?(form)).to be false

      described_class.write!(form, fields, page1.id => { 'jumps' => [jump(often, :present, goto: page3)] })
      expect(described_class.any?(form)).to be true

      described_class.write!(form, fields, page1.id => { 'next' => page3.id })
      expect(described_class.any?(form)).to be true

      described_class.write!(form, fields, satisfied.id => { 'display' => { 'all' => [{ 'field' => often.id, 'op' => 'present' }] } })
      expect(described_class.any?(form)).to be true
    end
  end

  describe '.write! and .read' do
    let(:fields) { form.custom_fields.order(:ordering).to_a }

    it 'round-trips a display rule' do
      logic = {
        satisfied.id => {
          'display' => { 'any' => [{ 'field' => often.id, 'op' => 'one_of', 'value' => [never.id, monthly.id] }, { 'field' => often.id, 'op' => 'absent' }] }
        }
      }

      described_class.write!(form, fields, logic)

      expect(rows.map { |row| row.slice(:action, :match) }).to eq([{ action: 'display', match: 'any' }])
      expect(described_class.read(form)).to eq(logic)
    end

    it 'refuses a rule in a rule, which one rule per action cannot hold' do
      logic = {
        satisfied.id => {
          'display' => { 'any' => [
            { 'all' => [{ 'field' => often.id, 'op' => 'one_of', 'value' => [never.id] }, { 'field' => often.id, 'op' => 'present' }] },
            { 'field' => often.id, 'op' => 'absent' }
          ] }
        }
      }

      expect { described_class.write!(form, fields, logic) }.to raise_error(described_class::UnsupportedLogic)
    end

    it 'round-trips a page display rule next to the page jumps, owned by the page as a field' do
      logic = {
        page2.id => { 'jumps' => [{ 'when' => { 'all' => [{ 'field' => satisfied.id, 'op' => 'one_of', 'value' => [5] }] }, 'goto' => page4.id }] },
        page3.id => {
          'display' => { 'any' => [{ 'field' => often.id, 'op' => 'one_of', 'value' => [never.id] }, { 'field' => satisfied.id, 'op' => 'lte', 'value' => 2 }] },
          'next' => FormLogic::END_TARGET
        }
      }

      described_class.write!(form, fields, logic)

      expect(rows.map { |row| row.slice(:owner, :action, :match) }).to contain_exactly(
        { owner: page2.id, action: 'jump', match: 'all' },
        { owner: page3.id, action: 'next' },
        { owner: page3.id, action: 'display', match: 'any' }
      )
      expect(FormLogicFieldRule.sole).to have_attributes(field_id: page3.id, action: 'display')
      expect(described_class.read(form)).to eq(logic)
    end

    it 'drops a rule on a question that is not in the form, and an option list without known options' do
      logic = { page1.id => { 'jumps' => [
        { 'when' => { 'all' => [{ 'field' => SecureRandom.uuid, 'op' => 'present' }] }, 'goto' => page3.id },
        { 'when' => { 'all' => [{ 'field' => often.id, 'op' => 'one_of', 'value' => [SecureRandom.uuid] }] }, 'goto' => page3.id },
        { 'when' => { 'all' => [{ 'field' => often.id, 'op' => 'none_of', 'value' => [SecureRandom.uuid] }] }, 'goto' => page4.id }
      ] } }

      described_class.write!(form, fields, logic)

      expect(described_class.read(form)).to eq(page1.id => { 'jumps' => [{ 'when' => { 'all' => [{ 'field' => often.id, 'op' => 'present' }] }, 'goto' => page4.id }] })
    end

    it 'refuses conditions that are not flat' do
      logic = { satisfied.id => { 'display' => { 'not' => { 'field' => often.id, 'op' => 'absent' } } } }

      expect { described_class.write!(form, fields, logic) }.to raise_error(described_class::UnsupportedLogic)
    end

    it 'refuses a condition outside a rule' do
      logic = { satisfied.id => { 'display' => { 'field' => often.id, 'op' => 'absent' } } }

      expect { described_class.write!(form, fields, logic) }.to raise_error(described_class::UnsupportedLogic)
    end
  end

  describe 'deleting what the rows refer to' do
    let(:fields) { form.custom_fields.order(:ordering).to_a }

    def write(jumps)
      described_class.write!(form, fields, page1.id => { 'jumps' => jumps })
    end

    it 'takes a deleted option out of a list' do
      write([{ 'when' => { 'all' => [{ 'field' => often.id, 'op' => 'one_of', 'value' => [never.id, monthly.id] }] }, 'goto' => page3.id }])

      never.destroy!

      expect(described_class.read(form)[page1.id]['jumps'].first['when']['all'].sole['value']).to eq([monthly.id])
    end

    it 'drops a rule whose list loses its last option, or a contains_all rule' do
      write([{ 'when' => { 'all' => [{ 'field' => often.id, 'op' => 'one_of', 'value' => [never.id] }] }, 'goto' => page3.id }])

      never.destroy!

      expect(described_class.read(form)).to eq({})
    end

    it 'turns an emptied excluding list into any answer' do
      write([{ 'when' => { 'all' => [{ 'field' => often.id, 'op' => 'none_of', 'value' => [never.id] }] }, 'goto' => page3.id }])

      never.destroy!

      expect(described_class.read(form)[page1.id]['jumps'].first['when']).to eq('all' => [{ 'field' => often.id, 'op' => 'present' }])
    end

    it 'drops a rule that uses a deleted question' do
      write([
        { 'when' => { 'all' => [{ 'field' => often.id, 'op' => 'present' }] }, 'goto' => page3.id },
        { 'when' => { 'all' => [{ 'field' => satisfied.id, 'op' => 'present' }] }, 'goto' => page4.id }
      ])

      often.destroy!

      expect(described_class.read(form)[page1.id]['jumps']).to eq([{ 'when' => { 'all' => [{ 'field' => satisfied.id, 'op' => 'present' }] }, 'goto' => page4.id }])
    end

    it 'drops an any rule that uses a deleted question' do
      write([{ 'when' => { 'any' => [
        { 'field' => often.id, 'op' => 'present' },
        { 'field' => satisfied.id, 'op' => 'gte', 'value' => 4 }
      ] }, 'goto' => page4.id }])

      often.destroy!

      expect(described_class.read(form)).to eq({})
    end

    it 'drops an any rule with a condition that can no longer match because of a deleted option' do
      write([
        { 'when' => { 'any' => [
          { 'field' => often.id, 'op' => 'one_of', 'value' => [never.id] },
          { 'field' => satisfied.id, 'op' => 'present' }
        ] }, 'goto' => page4.id },
        { 'when' => { 'all' => [{ 'field' => satisfied.id, 'op' => 'present' }] }, 'goto' => page3.id }
      ])

      never.destroy!

      expect(described_class.read(form)[page1.id]['jumps']).to eq([{ 'when' => { 'all' => [{ 'field' => satisfied.id, 'op' => 'present' }] }, 'goto' => page3.id }])
    end

    it 'keeps an all rule whose excluding condition is left without options' do
      write([{ 'when' => { 'all' => [
        { 'field' => often.id, 'op' => 'none_of', 'value' => [never.id] },
        { 'field' => satisfied.id, 'op' => 'present' }
      ] }, 'goto' => page4.id }])

      never.destroy!

      expect(described_class.read(form)[page1.id]['jumps']).to eq([{ 'when' => { 'all' => [
        { 'field' => often.id, 'op' => 'present' },
        { 'field' => satisfied.id, 'op' => 'present' }
      ] }, 'goto' => page4.id }])
    end

    context 'with a matrix' do
      let!(:matrix) { create(:custom_field_matrix_linear_scale, resource: form, key: 'matrix') }
      let(:statement) { matrix.matrix_statements.first }
      let(:other_statement) { matrix.matrix_statements.last }

      it 'round-trips a condition on a statement' do
        logic = [{ 'when' => { 'all' => [{ 'field' => matrix.id, 'statement' => statement.id, 'op' => 'one_of', 'value' => [2] }] }, 'goto' => page3.id }]
        write(logic)

        expect(described_class.read(form)[page1.id]['jumps']).to eq(logic)
      end

      it 'drops a rule on a statement that is not in the form' do
        write([{ 'when' => { 'all' => [{ 'field' => matrix.id, 'statement' => SecureRandom.uuid, 'op' => 'present' }] }, 'goto' => page3.id }])

        expect(described_class.read(form)).to eq({})
      end

      it 'drops a rule that uses a deleted statement, and keeps the rules on the other statements' do
        write([
          { 'when' => { 'all' => [{ 'field' => matrix.id, 'statement' => statement.id, 'op' => 'present' }] }, 'goto' => page3.id },
          { 'when' => { 'all' => [{ 'field' => matrix.id, 'statement' => other_statement.id, 'op' => 'present' }] }, 'goto' => page4.id }
        ])

        statement.destroy!

        expect(described_class.read(form)[page1.id]['jumps']).to eq(
          [{ 'when' => { 'all' => [{ 'field' => matrix.id, 'statement' => other_statement.id, 'op' => 'present' }] }, 'goto' => page4.id }]
        )
      end

      it 'drops the rules on its statements with the matrix' do
        write([{ 'when' => { 'all' => [{ 'field' => matrix.id, 'statement' => statement.id, 'op' => 'present' }] }, 'goto' => page3.id }])

        matrix.destroy!

        expect(described_class.read(form)).to eq({})
      end

      it 'refuses a statement of another question' do
        condition = FormLogicCondition.new(source_field: often, source_statement: statement)

        expect(condition).not_to be_valid
        expect(condition.errors.details[:source_statement]).to eq([{ error: :invalid }])
      end
    end

    it 'ends the survey instead of jumping to a deleted page' do
      write([{ 'when' => { 'all' => [{ 'field' => often.id, 'op' => 'present' }] }, 'goto' => page3.id }])

      page3.destroy!

      expect(described_class.read(form)[page1.id]['jumps'].first['goto']).to eq(FormLogic::END_TARGET)
    end

    it 'ends the survey instead of going on to a deleted next page' do
      described_class.write!(form, fields, page1.id => { 'next' => page3.id })

      page3.destroy!

      expect(described_class.read(form)).to eq(page1.id => { 'next' => FormLogic::END_TARGET })
    end

    it 'drops the jumps and next page of a deleted page' do
      described_class.write!(form, fields, page1.id => { 'jumps' => [jump(often, :present, goto: page3)], 'next' => page4.id })

      page1.destroy!

      expect(described_class.read(form)).to eq({})
    end

    it 'deletes the rows with their form' do
      described_class.write!(form, fields, page1.id => { 'jumps' => [jump(often, :one_of, [never.id], goto: page3)], 'next' => page4.id })

      form.destroy!

      expect(FormLogicJump.count + FormLogicNextPage.count + FormLogicFieldRule.count + FormLogicCondition.count + FormLogicConditionOption.count).to eq(0)
    end
  end
end
