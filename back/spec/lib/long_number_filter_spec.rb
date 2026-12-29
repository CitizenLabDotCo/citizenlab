# frozen_string_literal: true

require 'rails_helper'

describe LongNumberFilter do
  describe '.filter' do
    it 'hides long numbers in a text' do
      expect(described_class.filter('Person 0101901234 not found.')).to eq 'Person [Filtered] not found.'
      expect(described_class.filter('INSZ 85.07.30-033.28, RUN 12.345.678-5')).to eq 'INSZ [Filtered], RUN [Filtered]'
      expect(described_class.filter('{"cpr":"010190-1234"}')).to eq '{"cpr":"[Filtered]"}'
    end

    it 'keeps short numbers, UUIDs, dates and IP addresses' do
      text = 'Error 40101 for 7f1c1f0e-1234-4a5b-9c3d-123456789012 at 2026-01-31 10:00:00 UTC ' \
             '(2026-01-31T10:00:00Z), connect to 192.168.100.25:5432 failed. Retry 192.168.100.25.'
      expect(described_class.filter(text)).to eq text
    end

    it 'filters the values of hashes and arrays, and does not change the original' do
      value = { id: 1_234_567_890, texts: ['nr 1234567890', nil], nested: { 'text' => '1234567890' } }

      expect(described_class.filter(value))
        .to eq(id: 1_234_567_890, texts: ['nr [Filtered]', nil], nested: { 'text' => '[Filtered]' })
      expect(value[:texts].first).to eq 'nr 1234567890'
    end
  end
end
