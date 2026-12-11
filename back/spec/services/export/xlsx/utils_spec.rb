# frozen_string_literal: true

require 'rails_helper'

describe Export::Xlsx::Utils do
  subject(:service) { described_class.new }

  describe 'escape_formula' do
    it 'retains non-strings' do
      expect(service.escape_formula(nil)).to be_nil
      expect(service.escape_formula(100)).to eq 100
      time = Time.zone.now
      expect(service.escape_formula(time)).to eq time
      date = Time.zone.today
      expect(service.escape_formula(date)).to eq date
    end

    it 'retains normal text' do
      text = '1 + 2 = 3'
      expect(service.escape_formula(text)).to eq text
    end

    it 'escapes formula injections' do
      text = "=cmd|' /C notepad'!'A1'"
      expect(service.escape_formula(text)).not_to eq text
    end
  end

  describe 'convert_to_text' do
    # The gem edits the string it is given in place. Callers pass a value read off a record, so
    # a conversion that rewrote it would flatten the record itself and be saved from there.
    it 'leaves the html it is given untouched' do
      html = +'<p><img src="https://example.com/tree.png">Trees for the square</p>'

      expect(service.convert_to_text(html)).to eq 'Trees for the square'
      expect(html).to eq '<p><img src="https://example.com/tree.png">Trees for the square</p>'
    end

    it 'accepts a frozen string' do
      expect(service.convert_to_text('<p>line1</p>')).to eq 'line1'
    end
  end

  describe 'convert_to_text_long_lines' do
    it 'converts html to text and replaces each newline by a space' do
      actual = service.convert_to_text_long_lines(+"<p>line1<p>\n<strong>line2</strong>")
      expect(actual).to eq 'line1 line2'
    end

    it 'leaves the html it is given untouched' do
      html = +'<p>line1<p>line2'

      service.convert_to_text_long_lines(html)

      expect(html).to eq '<p>line1<p>line2'
    end
  end

  describe '#sanitize_sheetname' do
    context 'when the sheetname can be sanitized' do
      using RSpec::Parameterized::TableSyntax

      where(:sheetname, :expected_sanitized_sheetname) do
        # rubocop:disable Lint/BinaryOperatorWithIdenticalOperands
        'sheet name'                          | 'sheet name'
        'sheet_name'                          | 'sheet_name'
        'sheet-name'                          | 'sheet-name'
        # rubocop:enable Lint/BinaryOperatorWithIdenticalOperands
        'sheet:name'                          | 'sheetname'
        "''leading-quotes"                    | 'leading-quotes'
        "trailing-quotes''"                   | 'trailing-quotes'
        'too_long......................|....' | 'too_long......................|'
        'With illegal characters \/*?:[]'     | 'With illegal characters '
        "#{'A' * 30}'s plan"                  | ('A' * 30)
      end

      with_them do
        specify do
          sanitized_sheetname = service.send(:sanitize_sheetname, sheetname)
          expect(sanitized_sheetname).to eq(expected_sanitized_sheetname)
        end
      end
    end

    context 'when the sheetname cannot be sanitized' do
      where(sheetname: ['History', "'History'", '[History]', '', '\/*?:[]'])

      with_them do
        specify do
          expect { service.send(:sanitize_sheetname, sheetname) }
            .to raise_error(Export::Xlsx::InvalidSheetnameError)
        end
      end
    end
  end

  describe '#multiloc_with_fallback_locale' do
    it "returns the value in the user's current locale if present" do
      idea = create(
        :idea,
        title_multiloc: { 'fr-FR' => 'Titre en français', 'en' => 'English title' },
        body_multiloc: { 'fr-FR' => '<p>Corps en français</p>', 'en' => '<p>English body</p>' }
      )

      result = service.multiloc_with_fallback_locale(idea, :title_multiloc)
      expect(result).to eq('English title')

      result = service.multiloc_with_fallback_locale(idea, :body_multiloc)
      expect(result).to eq('English body')
    end

    it "falls back to another locale if the value in the user's current locale is blank" do
      idea = create(
        :idea,
        title_multiloc: { 'en' => '', 'fr-FR' => 'Titre en français' },
        body_multiloc: { 'en' => '', 'fr-FR' => '<p>Corps en français</p>' }
      )

      result = service.multiloc_with_fallback_locale(idea, :title_multiloc)
      expect(result).to eq('Titre en français')

      result = service.multiloc_with_fallback_locale(idea, :body_multiloc)
      expect(result).to eq('Corps en français')
    end
  end
end
