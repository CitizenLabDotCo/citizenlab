# frozen_string_literal: true

require 'rails_helper'

RSpec.describe FormLogic::ReferenceWalker do
  def leaf(field, op, value = :none)
    value == :none ? { 'field' => field, 'op' => op } : { 'field' => field, 'op' => op, 'value' => value }
  end

  let(:page_logic) do
    {
      'jumps' => [
        { 'when' => leaf('colour', 'one_of', %w[red blue]), 'goto' => 'p3' },
        { 'when' => { 'all' => [leaf('tags', 'contains_all', %w[a b]), { 'not' => leaf('score', 'gte', 3) }] }, 'goto' => 'end' },
        { 'when' => leaf('colour', 'none_of', %w[red]), 'goto' => 'p4' }
      ],
      'next' => 'p2'
    }
  end
  let(:question_logic) do
    { 'display' => { 'any' => [leaf('colour', 'one_of', %w[red]), leaf('tags', 'contains_any', %w[b])] }, 'required_if' => leaf('score', 'absent') }
  end

  describe '.references' do
    it 'lists every field, option and page the logic points to' do
      expect(described_class.references(page_logic)).to eq(
        fields: %w[colour tags score], options: %w[red blue a b], pages: %w[p3 p4 p2]
      )
      expect(described_class.references(question_logic)).to eq(fields: %w[colour tags score], options: %w[red b], pages: [])
    end

    it 'does not count end, numbers or null targets' do
      expect(described_class.references('jumps' => [{ 'when' => leaf('s', 'one_of', [1, 2]), 'goto' => 'end' }], 'next' => nil))
        .to eq(fields: %w[s], options: [], pages: [])
    end

    it 'is empty for no logic' do
      expect(described_class.references({})).to eq(fields: [], options: [], pages: [])
    end
  end

  describe '.remap' do
    it 'replaces every field, option and page id in the map' do
      map = { 'colour' => 'colour2', 'red' => 'red2', 'p3' => 'p3b', 'p2' => 'p2b', 'tags' => 'tags2', 'a' => 'a2' }

      expect(described_class.remap(page_logic, map)).to eq(
        'jumps' => [
          { 'when' => leaf('colour2', 'one_of', %w[red2 blue]), 'goto' => 'p3b' },
          { 'when' => { 'all' => [leaf('tags2', 'contains_all', %w[a2 b]), { 'not' => leaf('score', 'gte', 3) }] }, 'goto' => 'end' },
          { 'when' => leaf('colour2', 'none_of', %w[red2]), 'goto' => 'p4' }
        ],
        'next' => 'p2b'
      )
    end

    it 'does not touch numbers, end or the original' do
      logic = { 'jumps' => [{ 'when' => leaf('s', 'eq', 3), 'goto' => 'end' }] }
      original = logic.deep_dup

      expect(described_class.remap(logic, { '3' => 'x', 'end' => 'p9', 's' => 's2' })).to eq(
        'jumps' => [{ 'when' => leaf('s2', 'eq', 3), 'goto' => 'end' }]
      )
      expect(logic).to eq(original)
    end

    it 'remaps question logic' do
      expect(described_class.remap(question_logic, { 'red' => 'r', 'score' => 's' })).to eq(
        'display' => { 'any' => [leaf('colour', 'one_of', %w[r]), leaf('tags', 'contains_any', %w[b])] }, 'required_if' => leaf('s', 'absent')
      )
    end
  end

  describe '.drop_option' do
    it 'removes the option from one_of, none_of and contains_any lists' do
      expect(described_class.drop_option(page_logic, 'blue')['jumps'].first['when']).to eq(leaf('colour', 'one_of', %w[red]))
      expect(described_class.drop_option(page_logic, 'b')['jumps'].pluck('goto')).to eq(%w[p3 p4])
    end

    it 'drops the whole rule, not just the part, when a part of a group becomes empty' do
      expect(described_class.drop_option(question_logic, 'b')).to eq('required_if' => leaf('score', 'absent'))
    end

    it 'drops a rule whose list becomes empty' do
      logic = { 'jumps' => [{ 'when' => leaf('colour', 'one_of', %w[red]), 'goto' => 'p3' }, { 'when' => leaf('colour', 'eq', 'x'), 'goto' => 'p4' }] }

      expect(described_class.drop_option(logic, 'red')['jumps'].pluck('goto')).to eq(%w[p4])
    end

    it 'turns an excluding list that becomes empty into any answer' do
      result = described_class.drop_option(page_logic, 'red')

      expect(result['jumps'].pluck('goto')).to eq(%w[p3 end p4])
      expect(result['jumps'].first['when']).to eq(leaf('colour', 'one_of', %w[blue]))
      expect(result['jumps'].last['when']).to eq(leaf('colour', 'present'))
      expect(described_class.drop_option({ 'display' => leaf('tags', 'contains_other_than', %w[a]) }, 'a')).to eq('display' => leaf('tags', 'present'))
    end

    it 'drops a contains_all rule entirely, because it can no longer hold' do
      expect(described_class.drop_option(page_logic, 'a')['jumps'].pluck('goto')).to eq(%w[p3 p4])
    end

    it 'drops a group rule entirely when any part becomes empty' do
      result = described_class.drop_option(question_logic, 'red')

      expect(result).to eq('required_if' => leaf('score', 'absent'))
    end

    it 'leaves logic without the option alone' do
      expect(described_class.drop_option(page_logic, 'zzz')).to eq(page_logic)
    end

    it 'removes jumps entirely when the last one goes' do
      logic = { 'jumps' => [{ 'when' => leaf('colour', 'one_of', %w[red]), 'goto' => 'p3' }] }

      expect(described_class.drop_option(logic, 'red')).to eq({})
    end
  end

  describe '.drop_field' do
    it 'drops every rule that uses the field' do
      expect(described_class.drop_field(page_logic, 'score')['jumps'].pluck('goto')).to eq(%w[p3 p4])
      expect(described_class.drop_field(question_logic, 'colour')).to eq('required_if' => leaf('score', 'absent'))
    end

    it 'drops jumps to a deleted page and clears a page default to it' do
      expect(described_class.drop_field(page_logic, 'p3')['jumps'].pluck('goto')).to eq(%w[end p4])
      expect(described_class.drop_field(page_logic, 'p2')).not_to have_key('next')
    end

    it 'can leave no logic at all' do
      expect(described_class.drop_field({ 'next' => 'p2' }, 'p2')).to eq({})
    end
  end

  describe 'stored (v1) logic' do
    let(:rules_logic) do
      { 'rules' => [
        { 'if' => 'red', 'goto_page_id' => 'p3' },
        { 'if' => 3, 'goto_page_id' => 'p4' },
        { 'if' => 'any_other_answer', 'goto_page_id' => 'form_end' },
        { 'if' => 'no_answer', 'goto_page_id' => 'p3' }
      ] }
    end

    it 'remaps option ids and targets, and leaves scale values and catch-alls alone' do
      expect(described_class.remap(rules_logic, { 'red' => 'r', 'p3' => 'q3', 'form_end' => 'e' })).to eq('rules' => [
        { 'if' => 'r', 'goto_page_id' => 'q3' },
        { 'if' => 3, 'goto_page_id' => 'p4' },
        { 'if' => 'any_other_answer', 'goto_page_id' => 'e' },
        { 'if' => 'no_answer', 'goto_page_id' => 'q3' }
      ])
      expect(described_class.remap({ 'next_page_id' => 'p3' }, { 'p3' => 'q3' })).to eq('next_page_id' => 'q3')
      expect(rules_logic['rules'].first['if']).to eq 'red'
    end

    it 'keeps an empty rules list and no logic as they are' do
      expect(described_class.remap({ 'rules' => [] }, { 'red' => 'r' })).to eq('rules' => [])
      expect(described_class.remap({}, { 'red' => 'r' })).to eq({})
    end

    it 'drops the rules of a deleted option' do
      expect(described_class.drop_option(rules_logic, 'red')['rules'].pluck('if')).to eq [3, 'any_other_answer', 'no_answer']
      expect(described_class.drop_option({ 'rules' => [{ 'if' => 'red', 'goto_page_id' => 'p3' }] }, 'red')).to eq('rules' => [])
      expect(described_class.drop_option({ 'next_page_id' => 'p3' }, 'p3')).to eq('next_page_id' => 'p3')
    end

    it 'drops the rules and the page default that go to a deleted page' do
      expect(described_class.drop_field(rules_logic, 'p3')['rules'].pluck('if')).to eq [3, 'any_other_answer']
      expect(described_class.drop_field({ 'next_page_id' => 'p3' }, 'p3')).to eq({})
      expect(described_class.drop_field({ 'next_page_id' => 'p4' }, 'p3')).to eq('next_page_id' => 'p4')
    end
  end
end
