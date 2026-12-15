# frozen_string_literal: true

require 'rails_helper'

describe ReportBuilder::Composition::WordingCheck do
  subject(:check) { described_class.new('en') }

  using RSpec::Parameterized::TableSyntax

  where(:sentence, :kind) do
    'Most respondents are regular visitors: 36 visit weekly and 9 daily.' | :quantity
    'Two thirds visit the park every week.'                               | :quantity
    'Several ideas raised the cost of parking.'                           | :quantity
    'The peak reflects an on-site session in the park.'                   | :cause
    'Turnout fell because of the school holidays.'                        | :cause
  end

  with_them do
    it 'names the sentence to hold against the numbers' do
      expect(check.loose([sentence])).to eq(kind => [sentence])
    end
  end

  where(:sentence) do
    [
      ['61 of 85 respondents (72%) want more benches.'],
      ['The most liked idea received 76 likes.'],
      ['Several options could be picked, so the 75 answers add up to more.'],
      ['The vote ran from 14 March to 7 April 2025.']
    ]
  end

  with_them do
    it 'leaves a sentence that states its count alone' do
      expect(check.loose([sentence])).to be_empty
    end
  end

  it 'takes a text sentence by sentence' do
    text = 'In all 100 people answered. Many of them live nearby. The park is used daily by 9.'

    expect(check.loose([text])).to eq(quantity: ['Many of them live nearby.'])
  end

  it 'reads the language of the report' do
    expect(described_class.new('nl-BE').loose(['De meerderheid koos voor de tunnel.']))
      .to eq(quantity: ['De meerderheid koos voor de tunnel.'])
  end

  it 'checks nothing in a language it has no words for' do
    expect(described_class.new('fi-FI').loose(['Most respondents agreed.'])).to be_empty
  end
end
