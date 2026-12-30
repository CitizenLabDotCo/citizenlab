# frozen_string_literal: true

require 'rails_helper'

RSpec.describe EmailConfirmation do
  describe '#confirm!' do
    it 'confirms the user email and deletes the confirmation' do
      user = create(:unconfirmed_user)
      expect(user.confirmation_required?).to be true
      confirmation = user.find_or_create_confirmation(:email_confirmation)
      confirmation.confirm!
      expect(user.confirmation_required?).to be false
      expect(user.email_confirmation).to be_nil
      expect(described_class.where(id: confirmation.id)).to be_empty
    end

    it 'works if the user also has new_email and it is the same email' do
      email = 'test@email.com'
      user = create(:unconfirmed_user, email: email, new_email: email)
      expect(user.confirmation_required?).to be true
      user.find_or_create_confirmation(:email_confirmation).confirm!
      expect(user.confirmation_required?).to be false
    end
  end

  describe '#code_usable?' do
    using RSpec::Parameterized::TableSyntax

    where(:code, :code_sent_at, :usable) do
      '123456' | 1.hour.ago   | true
      '123456' | 25.hours.ago | false
      '123456' | nil          | false
      nil      | 1.hour.ago   | false
    end

    with_them do
      it 'is only true for a code that was sent and has not expired' do
        confirmation = create(:unconfirmed_user).find_or_create_confirmation(:email_confirmation)
        confirmation.update!(code: code, code_sent_at: code_sent_at)

        expect(confirmation.code_usable?).to be usable
      end
    end
  end
end
