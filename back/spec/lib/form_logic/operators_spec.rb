# frozen_string_literal: true

require 'rails_helper'

RSpec.describe FormLogic::Conditions do
  describe 'operators.json' do
    definition = described_class::DEFINITION
    input_types = Rails.root.glob('lib/input_type_strategy/*.rb').map { |file| File.basename(file, '.rb') }.excluding('base')

    it 'gives the operators of an input type, or those of every other type' do
      expect(described_class.operators_for('select')).to eq(%w[one_of none_of present absent])
      expect(described_class.operators_for('number')).to eq(%w[lt lte gt gte eq present absent])
      expect(described_class.operators_for('page')).to eq([])
      expect(described_class.operators_for('text')).to eq(definition['other_input_types'])
    end

    it 'names only input types that have a strategy, each once' do
      listed = definition['by_input_type'].flat_map { |group| group['input_types'] }

      expect(listed - input_types).to be_empty
      expect(listed).to eq(listed.uniq)
    end

    it 'names jump sources that have a strategy, each once' do
      sources = definition['jump_sources'].values.flatten

      expect(sources - input_types).to be_empty
      expect(sources).to eq(sources.uniq)
    end

    it 'uses only operators the engine evaluates' do
      lists = definition.except('description', 'operators', 'by_input_type', 'jump_sources').values
      used = (lists + definition['by_input_type'].pluck('operators')).flatten

      expect(used.uniq - described_class::OPERATORS).to be_empty
      described_class::OPERATORS.each do |operator|
        expect { described_class.operator_match?(operator, nil, nil) }.not_to raise_error
      end
    end
  end
end
