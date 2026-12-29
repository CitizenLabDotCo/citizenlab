# frozen_string_literal: true

require 'rails_helper'

# Sign-in through SSO when an existing account already uses the email that the SSO returns.
# fake_sso stands for a sign-in method that anybody can use and that says the email it
# returns is confirmed.
describe OmniauthCallbackController do
  let(:sso_email) { 'billy_fixed@example.com' }
  let(:auth_hash) do
    OmniAuth::AuthHash.new(
      provider: 'fake_sso',
      uid: 'billy_fixed',
      info: { email: sso_email, email_verified: true, first_name: 'Billy', last_name: 'Fixed' },
      extra: { raw_info: { sub: 'billy_fixed', email: sso_email, email_verified: true, gender: 'male', birthdate: '1980-01-01' } }
    )
  end

  before do
    allow_test_id_methods
    configuration = AppConfiguration.instance
    configuration.settings['id_config'] = { allowed: true, enabled: true, id_methods: [{ name: 'fake_sso' }] }
    configuration.save!

    OmniAuth.config.test_mode = true
    OmniAuth.config.mock_auth[:fake_sso] = auth_hash
    host! 'example.org'
  end

  after { OmniAuth.config.test_mode = false }

  def sign_in_with_sso
    get '/auth/fake_sso'
    follow_redirect!
  end

  def signed_in_user
    token = cookies[AuthToken::Cookie::NAME]
    AuthToken::AuthToken.new(token: token).entity_for(User) if token.present?
  end

  def sso_identity
    Identity.find_by(provider: 'fake_sso', uid: 'billy_fixed')
  end

  shared_examples 'a refused sign-in' do
    it 'does not sign in and asks to sign in another way' do
      expect { sign_in_with_sso }.not_to change { [User.count, Identity.count] }

      expect(signed_in_user).to be_nil
      expect(response.location).to include('authentication_error=true', 'error_code=account_link_not_allowed')
    end
  end

  context 'when an account with a role uses the email and has no identity' do
    using RSpec::Parameterized::TableSyntax

    where(:case_name, :factory, :account_email) do
      'an admin'                   | :admin                    | 'billy_fixed@example.com'
      'a project moderator'        | :project_moderator        | 'billy_fixed@example.com'
      'a folder moderator'         | :project_folder_moderator | 'billy_fixed@example.com'
      'a space moderator'          | :space_moderator          | 'billy_fixed@example.com'
      'an admin, other lettercase' | :admin                    | 'Billy_Fixed@Example.com'
    end

    with_them do
      let!(:account) { create(factory, email: account_email) }

      it_behaves_like 'a refused sign-in'

      it 'leaves the account as it is' do
        expect { sign_in_with_sso }.not_to(change { account.reload.attributes })

        expect(account.identities).to be_empty
      end
    end
  end

  context 'when the sign-in was started with the parameters that the front end sends' do
    before { create(:admin, email: sso_email) }

    it 'returns to the same page, with one value for each parameter' do
      get '/auth/fake_sso?sso_flow=signup&sso_pathname=%2Fen%2Fprojects'
      follow_redirect!

      return_uri = URI.parse(response.location)
      expect(return_uri.path).to eq '/en/projects'
      expect(URI.decode_www_form(return_uri.query)).to contain_exactly(
        %w[sso_flow signin], %w[error_code account_link_not_allowed], %w[authentication_error true]
      )
    end
  end

  context 'when the account with a role has a password and an email that was never confirmed' do
    let!(:account) do
      create(:unconfirmed_user, email: sso_email, password: 'democracy2.0', roles: [{ type: 'admin' }])
    end

    it_behaves_like 'a refused sign-in'

    it 'keeps the account' do
      sign_in_with_sso

      expect(User.find_by(id: account.id)).to be_present
    end
  end

  context 'when the account with a role already has an identity of this method' do
    let!(:admin) { create(:admin, email: sso_email) }

    before { create(:identity, user: admin, provider: 'fake_sso', uid: 'billy_fixed') }

    it 'signs in to it' do
      expect { sign_in_with_sso }.not_to change { [User.count, Identity.count] }

      expect(signed_in_user).to eq admin
      expect(response.location).to include('sso_flow=signin', 'sso_success=true')
    end
  end

  context 'when the account with a role is verified by this method with the same uid' do
    let!(:admin) { create(:admin, email: sso_email) }

    before { Verification::VerificationService.new.verify_omniauth(auth: auth_hash, user: admin) }

    it 'signs in to it and stores the identity' do
      sign_in_with_sso

      expect(signed_in_user).to eq admin
      expect(sso_identity.user).to eq admin
    end
  end

  context 'when an account without a role uses the email' do
    let!(:resident) { create(:user, email: sso_email) }

    it 'signs in to it and stores the identity' do
      expect { sign_in_with_sso }.not_to change(User, :count)

      expect(signed_in_user).to eq resident
      expect(sso_identity.user).to eq resident
    end
  end

  context 'when a pending invite without a role uses the email' do
    let!(:invitee) { create(:invited_user, email: sso_email) }

    it 'accepts the invite and signs in' do
      sign_in_with_sso

      expect(invitee.reload.invite_status).to eq 'accepted'
      expect(invitee.invitee_invite.accepted_at).to be_present
      expect(signed_in_user).to eq invitee
    end
  end

  context 'when a pending invite that gives a role uses the email' do
    let!(:invitee) { create(:invited_user, email: sso_email, roles: [{ type: 'admin' }]) }

    it_behaves_like 'a refused sign-in'

    it 'does not accept the invite' do
      sign_in_with_sso

      expect(invitee.reload.invite_status).to eq 'pending'
      expect(invitee.invitee_invite.accepted_at).to be_nil
      expect(invitee.identities).to be_empty
    end
  end

  # Where password login is off, a confirmed email from the SSO replaces the email of the
  # account that the identity belongs to.
  context 'when the SSO now returns the email of an account with a role for a linked resident' do
    let!(:admin) { create(:admin, email: sso_email) }
    let!(:resident) { create(:user, email: 'resident@example.com') }

    before do
      create(:identity, user: resident, provider: 'fake_sso', uid: 'billy_fixed')
      configuration = AppConfiguration.instance
      configuration.settings['password_login'] = { allowed: true, enabled: false }
      configuration.save!
    end

    it 'changes neither account' do
      expect { sign_in_with_sso }.not_to(change { [admin.reload.attributes, resident.reload.email] })

      expect(signed_in_user).not_to eq admin
      expect(admin.identities).to be_empty
      expect(sso_identity.user).to eq resident
    end
  end
end
