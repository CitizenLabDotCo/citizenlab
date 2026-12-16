# frozen_string_literal: true

require 'rails_helper'

RSpec.describe InputTypeStrategy::Base do
  describe '#logic_operators' do
    definition = FormLogic::Conditions::DEFINITION
    input_types = Rails.root.glob('lib/input_type_strategy/*.rb').map { |file| File.basename(file, '.rb') }.excluding('base')

    it "reads the operators of the strategy's input type from operators.json" do
      expect(InputTypeStrategy::Select.new(nil).logic_operators).to eq(%w[one_of none_of present absent])
      expect(InputTypeStrategy::Page.new(nil).logic_operators).to eq([])
      expect(InputTypeStrategy::Text.new(nil).logic_operators).to eq(definition['other_input_types'])
    end

    it 'names only input types that have a strategy, each once' do
      listed = definition['by_input_type'].flat_map { |group| group['input_types'] }

      expect(listed - input_types).to be_empty
      expect(listed).to eq(listed.uniq)
    end

    it 'uses only operators the engine evaluates' do
      lists = definition.except('description', 'operators', 'by_input_type').values
      used = (lists + definition['by_input_type'].pluck('operators')).flatten

      expect(used.uniq - FormLogic::Conditions::OPERATORS).to be_empty
      FormLogic::Conditions::OPERATORS.each do |operator|
        expect { FormLogic::Conditions.operator_match?(operator, nil, nil) }.not_to raise_error
      end
    end
  end
end
