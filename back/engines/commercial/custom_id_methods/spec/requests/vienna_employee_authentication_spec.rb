# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

require_relative 'vienna_shared'

context 'Vienna SAML employee authentication' do
  include_context 'with Vienna SAML authentication enabled', 'vienna_employee'

  include_examples 'authenticates when the user does not exist yet', 'vienna_employee'
  include_examples 'authenticates when the user was already registered with Vienna SAML'

  context 'when the user already exists' do
    before do
      create(:user, email: 'philipp.test@extern.wien.gv.at')
      send_auth_request
    end

    it 'updates the user attributes with the data from the auth response' do
      user = User.find_by(email: 'philipp.test@extern.wien.gv.at')
      expect(user).to have_attributes(first_name: 'Philipp', last_name: 'Preß')
    end

    it 'sets the JWT auth token and redirects to home page' do
      expect(cookies[AuthToken::Cookie::NAME]).to be_present
      expect(response).to redirect_to('/en/?sso_flow=signin&sso_success=true')
    end
  end

  # The organisation's staff sign in with this method, so its email also links to an account that has a role.
  context 'when an admin without an identity already uses the email' do
    let!(:admin) { create(:admin, email: 'philipp.test@extern.wien.gv.at') }

    before { send_auth_request }

    it 'signs in to the admin account and stores the identity' do
      expect(response).to redirect_to('/en/?sso_flow=signin&sso_success=true')
      expect(cookies[AuthToken::Cookie::NAME]).to be_present
      expect(admin.identities.pluck(:provider)).to eq ['vienna_employee']
    end
  end
end
