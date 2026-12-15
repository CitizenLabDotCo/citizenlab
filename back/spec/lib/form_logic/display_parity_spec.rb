# frozen_string_literal: true

require 'rails_helper'

# Display condition and jump pruning parity: the same fixtures run in
# front/app/components/FormBuilder/displayConditions.parity.test.ts, so the form builder and the
# backend agree on display conditions, and on what of a page's jumps is no longer in the form.
RSpec.describe FormLogic do
  fixture_dir = Rails.root.join('spec/fixtures/form_logic')
  fixture = ->(name) { JSON.parse(File.read(fixture_dir.join("#{name}.json"))) }
  fields_of = ->(test_case) { test_case['fields'].map { |field| FormLogic::Field.from_h(field) } }
  logic_of = ->(test_case) { test_case['fields'].to_h { |field| [field['id'], field['logic'] || {}] } }

  describe 'display/operators.json' do
    operators = fixture.call('display/operators')['operators']
    input_types = Rails.root.glob('lib/input_type_strategy/*.rb').map { |file| File.basename(file, '.rb') }.excluding('base')

    it 'lists every input type' do
      expect(operators.keys).to match_array(input_types)
    end

    it 'lets saving accept exactly the display operators the builder offers' do
      expect(FormLogic::Conditions::BUILDER_DISPLAY_OPERATORS).to match_array(fixture.call('display/operators')['builder_display_operators'])
    end

    it 'lets saving accept exactly the number comparisons the builder offers' do
      expect(FormLogic::Conditions::BUILDER_NUMBER_OPERATORS).to match_array(fixture.call('display/operators')['builder_number_operators'])
    end

    operators.each do |input_type, expected|
      it "#{input_type} supports #{expected.inspect}" do
        strategy = "InputTypeStrategy::#{input_type.camelize}".constantize.new(nil)
        expect(strategy.logic_operators).to eq(expected)
      end
    end
  end

  describe 'display/pruning.json' do
    fixture.call('display/pruning')['cases'].each do |test_case|
      it test_case['description'] do
        pruned = FormLogic::Pruner.new(fields_of.call(test_case)).call(logic_of.call(test_case))

        test_case['expected'].each do |field_id, display|
          expect(pruned.fetch(field_id)['display']).to eq(display)
        end
      end
    end
  end

  describe 'jumps/pruning.json' do
    fixture.call('jumps/pruning')['cases'].each do |test_case|
      it test_case['description'] do
        pruned = FormLogic::Pruner.new(fields_of.call(test_case)).call(logic_of.call(test_case))

        test_case['expected'].each do |page_id, jumps|
          expect(pruned.fetch(page_id)['jumps'] || []).to eq(jumps)
        end
      end
    end
  end

  describe 'display/errors.json' do
    # The Validator's error codes that the builder reports as each of its errors.
    builder_errors = {
      'source' => %i[
        unknown_field source_is_page source_disabled source_after_target operator_not_supported
        statement_missing unknown_statement
      ],
      'answers' => %i[invalid_value]
    }

    fixture.call('display/errors')['cases'].each do |test_case|
      it test_case['description'] do
        errors = FormLogic::Validator.new(fields_of.call(test_case), logic_of.call(test_case)).call
        codes = Array(errors[test_case['field']]).select { |error| error[:path].start_with?('display') }.pluck(:error)

        if test_case['expected']
          expect(codes).to be_present
          expect(codes).to all(be_in(builder_errors.fetch(test_case['expected'])))
        else
          expect(codes).to be_empty
        end
      end
    end
  end
end
