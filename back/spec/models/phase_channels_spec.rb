# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Phase do
  describe 'channels' do
    it 'turns every channel on for a new phase' do
      expect(create(:phase).channels).to match_array Phase::CHANNELS
    end

    it 'accepts known channels' do
      expect(build(:phase, channels: %w[paper email])).to be_valid
      expect(build(:phase, channels: [])).to be_valid
    end

    it 'rejects unknown channels and non-array values' do
      [%w[online], %w[fax], 'email', nil].each do |value|
        phase = build(:phase, channels: value)
        expect(phase).not_to be_valid
        expect(phase.errors.of_kind?(:channels, :invalid)).to be true
      end
    end

    it 'keeps online and phone always on' do
      phase = build(:phase, channels: %w[email])

      expect(%w[online phone email].map { phase.channel_enabled?(it) }).to all(be true)
      expect(phase.channel_enabled?('whatsapp')).to be false
    end
  end
end
