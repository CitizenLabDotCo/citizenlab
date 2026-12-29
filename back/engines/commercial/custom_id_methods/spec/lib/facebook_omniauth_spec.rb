# frozen_string_literal: true

require 'rails_helper'

describe CustomIdMethods::Facebook::FacebookOmniauth do
  describe '#profile_to_user_attrs' do
    it 'does not log the authentication response when the gender is missing' do
      auth = OmniAuth::AuthHash.new(
        provider: 'facebook',
        info: { first_name: 'Jane', last_name: 'Doe', email: 'jane@example.com' },
        credentials: { token: 'test-token' },
        extra: { raw_info: { locale: 'en_US' } }
      )

      expect(Rails.logger).to receive(:info).with('Gender was not provided by facebook')
      expect(described_class.new.profile_to_user_attrs(auth)).to include(first_name: 'Jane', email: 'jane@example.com')
    end
  end
end
