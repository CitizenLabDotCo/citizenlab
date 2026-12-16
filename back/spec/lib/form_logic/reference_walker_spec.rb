# frozen_string_literal: true

require 'rails_helper'

RSpec.describe FormLogic::ReferenceWalker do
  def condition(field, op, value = :none, statement: nil)
    result = { 'field' => field }
    result['statement'] = statement if statement
    result['op'] = op
    result['value'] = value unless value == :none
    result
  end

  # A rule with one condition.
  def single(...)
    { 'all' => [condition(...)] }
  end

  let(:page_logic) do
    {
      'jumps' => [
        { 'when' => single('colour', 'one_of', %w[red blue]), 'goto' => 'p3' },
        { 'when' => { 'all' => [condition('tags', 'contains_all', %w[a b]), condition('score', 'gte', 3)] }, 'goto' => 'end' },
        { 'when' => single('colour', 'none_of', %w[red]), 'goto' => 'p4' }
      ],
      'next' => 'p2'
    }
  end
  let(:question_logic) do
    { 'display' => { 'any' => [condition('colour', 'one_of', %w[red]), condition('tags', 'contains_any', %w[b])] }, 'required_if' => single('score', 'absent') }
  end

  describe '.references' do
    it 'lists every field, option and page the logic points to' do
      expect(described_class.references(page_logic)).to eq(
        fields: %w[colour tags score], statements: [], options: %w[red blue a b], pages: %w[p3 p4 p2]
      )
      expect(described_class.references(question_logic)).to eq(fields: %w[colour tags score], statements: [], options: %w[red b], pages: [])
    end

    it 'does not count end, numbers or null targets' do
      expect(described_class.references('jumps' => [{ 'when' => single('s', 'one_of', [1, 2]), 'goto' => 'end' }], 'next' => nil))
        .to eq(fields: %w[s], statements: [], options: [], pages: [])
    end

    it 'lists the matrix statements conditions name' do
      logic = { 'display' => single('matrix', 'one_of', [1], statement: 'safety') }

      expect(described_class.references(logic)).to eq(fields: %w[matrix], statements: %w[safety], options: [], pages: [])
    end

    it 'is empty for no logic' do
      expect(described_class.references({})).to eq(fields: [], statements: [], options: [], pages: [])
    end
  end

  describe '.remap' do
    it 'replaces every field, option and page id in the map' do
      map = { 'colour' => 'colour2', 'red' => 'red2', 'p3' => 'p3b', 'p2' => 'p2b', 'tags' => 'tags2', 'a' => 'a2' }

      expect(described_class.remap(page_logic, map)).to eq(
        'jumps' => [
          { 'when' => single('colour2', 'one_of', %w[red2 blue]), 'goto' => 'p3b' },
          { 'when' => { 'all' => [condition('tags2', 'contains_all', %w[a2 b]), condition('score', 'gte', 3)] }, 'goto' => 'end' },
          { 'when' => single('colour2', 'none_of', %w[red2]), 'goto' => 'p4' }
        ],
        'next' => 'p2b'
      )
    end

    it 'replaces the statement of a matrix condition' do
      logic = { 'display' => single('matrix', 'one_of', [1], statement: 'safety') }

      expect(described_class.remap(logic, { 'matrix' => 'matrix2', 'safety' => 'safety2' })).to eq(
        'display' => single('matrix2', 'one_of', [1], statement: 'safety2')
      )
    end

    it 'does not touch numbers, end or the original' do
      logic = { 'jumps' => [{ 'when' => single('s', 'eq', 3), 'goto' => 'end' }] }
      original = logic.deep_dup

      expect(described_class.remap(logic, { '3' => 'x', 'end' => 'p9', 's' => 's2' })).to eq(
        'jumps' => [{ 'when' => single('s2', 'eq', 3), 'goto' => 'end' }]
      )
      expect(logic).to eq(original)
    end

    it 'remaps question logic' do
      expect(described_class.remap(question_logic, { 'red' => 'r', 'score' => 's' })).to eq(
        'display' => { 'any' => [condition('colour', 'one_of', %w[r]), condition('tags', 'contains_any', %w[b])] }, 'required_if' => single('s', 'absent')
      )
    end
  end

  describe '.drop_option' do
    it 'removes the option from one_of, none_of and contains_any lists' do
      expect(described_class.drop_option(page_logic, 'blue')['jumps'].first['when']).to eq(single('colour', 'one_of', %w[red]))
      expect(described_class.drop_option(page_logic, 'b')['jumps'].pluck('goto')).to eq(%w[p3 p4])
    end

    it 'drops the whole rule, not just the condition, when one of its conditions becomes empty' do
      expect(described_class.drop_option(question_logic, 'b')).to eq('required_if' => single('score', 'absent'))
    end

    it 'drops a rule whose list becomes empty' do
      logic = { 'jumps' => [{ 'when' => single('colour', 'one_of', %w[red]), 'goto' => 'p3' }, { 'when' => single('colour', 'eq', 'x'), 'goto' => 'p4' }] }

      expect(described_class.drop_option(logic, 'red')['jumps'].pluck('goto')).to eq(%w[p4])
    end

    it 'turns an excluding list that becomes empty into any answer' do
      result = described_class.drop_option(page_logic, 'red')

      expect(result['jumps'].pluck('goto')).to eq(%w[p3 end p4])
      expect(result['jumps'].first['when']).to eq(single('colour', 'one_of', %w[blue]))
      expect(result['jumps'].last['when']).to eq(single('colour', 'present'))
      expect(described_class.drop_option({ 'display' => single('tags', 'contains_other_than', %w[a]) }, 'a')).to eq('display' => single('tags', 'present'))
    end

    it 'drops a contains_all rule entirely, because it can no longer hold' do
      expect(described_class.drop_option(page_logic, 'a')['jumps'].pluck('goto')).to eq(%w[p3 p4])
    end

    it 'drops an any rule entirely when any condition becomes empty' do
      result = described_class.drop_option(question_logic, 'red')

      expect(result).to eq('required_if' => single('score', 'absent'))
    end

    it 'leaves what is not a rule of conditions as it is, for the Validator to refuse' do
      bare = { 'field' => 'colour', 'op' => 'one_of', 'value' => %w[red] }
      negated = { 'not' => single('colour', 'one_of', %w[red]) }

      expect(described_class.drop_option({ 'display' => bare }, 'red')).to eq('display' => bare)
      expect(described_class.drop_option({ 'display' => negated }, 'red')).to eq('display' => negated)
    end

    it 'leaves logic without the option alone' do
      expect(described_class.drop_option(page_logic, 'zzz')).to eq(page_logic)
    end

    it 'removes jumps entirely when the last one goes' do
      logic = { 'jumps' => [{ 'when' => single('colour', 'one_of', %w[red]), 'goto' => 'p3' }] }

      expect(described_class.drop_option(logic, 'red')).to eq({})
    end
  end

  describe '.drop_field' do
    it 'drops every rule that uses the field' do
      expect(described_class.drop_field(page_logic, 'score')['jumps'].pluck('goto')).to eq(%w[p3 p4])
      expect(described_class.drop_field(question_logic, 'colour')).to eq('required_if' => single('score', 'absent'))
    end

    it 'drops jumps to a deleted page and clears a page default to it' do
      expect(described_class.drop_field(page_logic, 'p3')['jumps'].pluck('goto')).to eq(%w[end p4])
      expect(described_class.drop_field(page_logic, 'p2')).not_to have_key('next')
    end

    it 'can leave no logic at all' do
      expect(described_class.drop_field({ 'next' => 'p2' }, 'p2')).to eq({})
    end
  end
end
