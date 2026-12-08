# frozen_string_literal: true

require 'rails_helper'

# The same fixtures run in front/app/utils/formLogic/walkSurvey.test.ts, so the Ruby walker
# and the TS walker cannot drift apart.
RSpec.describe FormLogic::SurveyWalker do
  fixture_dir = Rails.root.join('spec/fixtures/form_logic/walker')
  files = Dir[fixture_dir.join('*.json')]

  it 'still has a full corpus' do
    expect(files.size).to be >= 12
    expect(files.sum { |file| JSON.parse(File.read(file))['cases'].size }).to be >= 200
  end

  files.each do |file|
    fixture = JSON.parse(File.read(file))

    describe File.basename(file) do
      fixture['cases'].each do |test_case|
        form = test_case['form']
        form = fixture.fetch('forms').fetch(form) if form.is_a?(String)

        it test_case['description'] do
          walker = described_class.new(form['fields'].map { |field| FormLogic::Field.from_h(field) })

          if test_case['raises']
            expect { walker.walk(test_case['answers']) }.to raise_error(FormLogic::InvalidProgram)
          else
            expect(walker.walk(test_case['answers']).to_h).to eq(test_case['expected'])
          end
        end
      end
    end
  end
end
