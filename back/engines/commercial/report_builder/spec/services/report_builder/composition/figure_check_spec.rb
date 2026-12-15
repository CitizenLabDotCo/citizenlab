# frozen_string_literal: true

require 'rails_helper'

describe ReportBuilder::Composition::FigureCheck do
  subject(:check) { described_class.new }

  before do
    check.see('Today: 2026-12-11. Phases: Vote, 2026-03-14 to 2026-04-07')
    check.see('2 row(s). [{"label":"Weekly","count":1472,"share":44.7},{"label":"Daily","count":38,"share":0.453}]')
  end

  using RSpec::Parameterized::TableSyntax

  where(:text, :unseen) do
    '1,472 votes were cast.'                 | []
    '1.472 stemmen werden uitgebracht.'      | []
    '1 472 votes ont été exprimés.'          | []
    'About 45% visit weekly.'                | []
    'A share of 44.7% visit weekly.'         | []
    '38 of them daily (45%).'                | []
    'Two thirds, 66%, visit weekly.'         | ['66%']
    '5,250 votes were cast.'                 | ['5,250']
    'The survey ran in 2026 over 3 phases.'  | []
    'Generated on 11 December 2026.'         | []
    'Report generated in July 2025.'         | ['2025']
    'Of 44 respondents, 38 answered.'        | ['44']
    'Only 9% disagreed.'                     | ['9%']
  end

  with_them do
    it 'names the figures that match nothing the run saw' do
      expect(check.unseen([text])).to eq unseen
    end
  end

  it 'names a figure once, however often it is written' do
    expect(check.unseen(['90 people came.', 'All 90 stayed.'])).to eq ['90']
  end
end
