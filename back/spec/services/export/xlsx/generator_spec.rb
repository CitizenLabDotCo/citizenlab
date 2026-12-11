# frozen_string_literal: true

require 'rails_helper'

describe Export::Xlsx::Generator do
  describe '#unique_sheet_names' do
    def sheet_names(*titles)
      phases = titles.map { |title| build_stubbed(:phase, title_multiloc: { 'en' => title }) }
      described_class.new.send(:unique_sheet_names, phases).values
    end

    context 'with titles that give known names' do
      using RSpec::Parameterized::TableSyntax

      long_title = 'A very long phase title that goes on and on'

      where(:case_name, :titles, :expected) do
        'keeps distinct titles, sanitized' | ['Ideas: round 1', 'Survey'] | ['Ideas round 1', 'Survey']
        'numbers titles equal once sanitized' | ['Phase 1: Ideation', 'Phase 1 Ideation'] | ['Phase 1 Ideation (1)', 'Phase 1 Ideation (2)']
        'numbers titles that only differ in case' | %w[Survey survey] | ['Survey (1)', 'survey (2)']
        'keeps the number within 31 characters' | [long_title, long_title] | ['A very long phase title tha (1)', 'A very long phase title tha (2)']
        'skips numbers that clash with another title' | ['Survey', 'survey', 'Survey (1)'] | ['Survey (2)', 'survey (3)', 'Survey (1)']
        'numbers duplicate History titles' | %w[History History] | ['History (1)', 'History (2)']
        'numbers a single History title' | ['History'] | ['History (1)']
        'skips numbers that clash once a leading apostrophe is stripped' | [": 'Survey", ": 'Survey", 'Survey (1)'] | ['Survey (2)', 'Survey (3)', 'Survey (1)']
        'numbers titles with nothing left after sanitizing' | ['???', ':'] | ['(1)', '(2)']
        'keeps apart titles equal once a trailing apostrophe is stripped' | ["#{'A' * 30}'s plan", 'A' * 30] | ["#{'A' * 27} (1)", "#{'A' * 27} (2)"]
      end

      with_them do
        it { expect(sheet_names(*titles)).to eq expected }
      end
    end

    it 'keeps long titles apart that only differ after the truncation' do
      first = 'A very long phase title that goes on and on'
      second = 'A very long phase title that ends differently'
      names = sheet_names(first, first, second, second)

      expect(names.map(&:downcase).uniq.size).to eq 4
      expect(names.map(&:length)).to all(be <= 31)
    end
  end
end
