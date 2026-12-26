# frozen_string_literal: true

require 'rails_helper'

RSpec.describe CustomIdMethods::IdCardLookup::LoadIdCardsJob do
  subject(:job) { described_class.new }

  it 'does not log its arguments' do
    expect(described_class.log_arguments?).to be false
  end

  describe '#perform' do
    let(:card_ids) do
      %w[
        aaa1
        bbb2
        ccc3
        ddd4
        eee5
        fff6
        ggg7
        hhh8
        iii9
      ]
    end

    it 'loads all given card_ids' do
      job.perform(card_ids)
      expect(CustomIdMethods::IdCardLookup::IdCard.count).to eq 9
    end
  end
end
