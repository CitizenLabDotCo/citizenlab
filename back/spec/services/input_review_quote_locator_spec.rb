# frozen_string_literal: true

require 'rails_helper'

RSpec.describe InputReviewQuoteLocator do
  subject(:locator) { described_class.new(text) }

  let(:text) { "Hello, I live on Linden Avenue.\nThe crossing at the school is  dangerous. Keep the library open until 8!" }

  it 'finds a quote copied word for word' do
    expect(locator.spans(['Linden Avenue'])).to eq [[17, 30]]
  end

  it 'finds a quote that differs in case and whitespace' do
    start = text.index('The crossing')

    expect(locator.spans(["the crossing at the school\nis dangerous."])).to eq [[start, start + 41]]
  end

  it 'drops quotes that are not in the message, too short or not text' do
    expect(locator.spans(['Close the market square', 'I', '', nil, 42, { 'a' => 'b' }])).to eq []
  end

  it 'sorts the ranges and merges overlapping ones' do
    library = text.index('Keep the library')

    expect(locator.spans(['library open until 8', 'Keep the library', 'Hello'])).to eq [[0, 5], [library, library + 29]]
  end

  it 'counts characters, not bytes' do
    expect(described_class.new('Café → parc ombragé').spans(['parc ombragé'])).to eq [[7, 19]]
  end

  it 'takes no quotes' do
    expect(locator.spans(nil)).to eq []
  end
end
