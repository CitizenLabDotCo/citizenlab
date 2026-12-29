# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

require_relative 'vienna_shared'

context 'Vienna SAML citizen authentication' do
  include_context 'with Vienna SAML authentication enabled', 'vienna_citizen'

  let(:sso_email) { 'philipp.test@extern.wien.gv.at' }

  def sso_identity
    Identity.find_by(provider: 'vienna_citizen', uid: 'wien1.prp9002@wien.gv.at')
  end

  before do
    configuration = AppConfiguration.instance
    configuration.settings['password_login'] = { allowed: true, enabled: false }
    configuration.save!
  end

  context 'when no account uses the email yet' do
    before { send_auth_request }

    it 'creates the user and identity, with the email still to be confirmed' do
      expect(sso_identity.user).to have_attributes(
        first_name: 'Philipp',
        last_name: 'Preß',
        email: nil,
        new_email: sso_email,
        confirmation_required: true
      )
    end

    it 'sets the JWT auth token and redirects to complete signup path' do
      expect(cookies[AuthToken::Cookie::NAME]).to be_present
      expect(response).to redirect_to('/en/?sso_flow=signup&sso_success=true')
    end
  end

  context 'when the SAML response has another email before the first one is confirmed' do
    it 'does not accept the code sent to the first email' do
      send_auth_request
      code = sso_identity.user.new_email_confirmation.code
      set_raw_info_attribute('urn:oid:0.9.2342.19200300.100.1.3', 'test393@citizenlab.co')
      send_auth_request

      post '/web_api/v1/user/confirm_code_new_email', params: { confirmation: { code: code } }

      expect(response).to have_http_status(:unprocessable_entity)
      expect(sso_identity.user).to have_attributes(email: nil, new_email: 'test393@citizenlab.co', confirmation_required: true)
    end
  end

  context 'when another account already uses the email' do
    let!(:owner) { create(:user, email: sso_email, first_name: 'Bob', last_name: 'Alice') }

    before { send_auth_request }

    it 'signs in to a separate account that still has to prove it owns the email' do
      expect(sso_identity.user).not_to eq owner
      expect(sso_identity.user).to have_attributes(email: nil, merge_target_email: sso_email)
      expect(owner.reload.identities).to be_empty
    end

    it 'does not change the existing account' do
      expect(owner.reload).to have_attributes(email: sso_email, first_name: 'Bob', last_name: 'Alice')
    end

    it 'signs in to the existing account once the two are merged' do
      AccountMergeService.new.merge!(source: sso_identity.user, target: owner, proof: :email_code)

      expect { send_auth_request }.not_to change(User, :count)
      expect(sso_identity.user).to eq owner
    end
  end

  context 'when an admin already uses the email' do
    let!(:admin) { create(:admin, email: sso_email) }

    before { send_auth_request }

    it 'does not give access to the admin account, not even by merging' do
      expect(sso_identity.user).not_to eq admin
      expect(sso_identity.user).not_to be_admin
      expect { AccountMergeService.new.merge!(source: sso_identity.user, target: admin, proof: :email_code) }
        .to raise_error(AccountMergeService::IneligibleError)
    end
  end

  context 'when the email belongs to a pending admin invite' do
    let!(:invite) { create(:invite, invitee: create(:admin, email: sso_email, invite_status: 'pending')) }

    it 'does not accept the invite' do
      send_auth_request

      expect(invite.reload.accepted_at).to be_nil
      expect(invite.invitee.identities).to be_empty
      expect(cookies[AuthToken::Cookie::NAME]).to be_blank
    end
  end

  context 'when the user is already linked' do
    let!(:user) { create(:user, email: sso_email) }

    before { create(:identity, user: user, provider: 'vienna_citizen', uid: 'wien1.prp9002@wien.gv.at') }

    it 'keeps their confirmed email when the SAML response has another one' do
      set_raw_info_attribute('urn:oid:0.9.2342.19200300.100.1.3', 'test393@citizenlab.co')

      expect { send_auth_request }.not_to change { [Identity.count, User.count] }
      expect(response).to redirect_to('/en/?sso_flow=signin&sso_success=true')
      expect(user.reload).to have_attributes(email: sso_email, new_email: nil, confirmation_required: false)
    end
  end

  context 'when the SAML response does not include first name and last name' do
    before do
      delete_raw_info_attribute('urn:oid:1.2.40.0.10.2.1.1.261.20')
      delete_raw_info_attribute('urn:oid:2.5.4.42')
      send_auth_request
    end

    it 'creates the user and identity with initials based on the email' do
      expect(sso_identity.user).to have_attributes(first_name: 'P', last_name: 'T')
    end
  end
end
