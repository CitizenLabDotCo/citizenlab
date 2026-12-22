# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

describe CustomIdMethods::NemlogIn::NemlogInOmniauth do
  let(:user) { create(:user, first_name: 'Rudolphi', last_name: 'Raindeari') }
  let(:token) { AuthToken::AuthToken.new(payload: user.to_token_payload).token }
  let(:saml_auth_response) do
    OmniAuth::AuthHash.new(
      {
        'provider' => 'nemlog_in',
        'uid' => 'https://data.gov.dk/model/core/eid/professional/uuid/82dc2343-7f37-465d-a523-7f3e24feca46',
        'info' => { 'name' => nil, 'email' => nil, 'first_name' => nil, 'last_name' => nil },
        'credentials' => {},
        'extra' => {
          'raw_info' => OneLogin::RubySaml::Attributes.new({
            # MitID Ervherv (professional) attributes:
            # 'https://data.gov.dk/concept/core/nsis/aal' => ['Substantial'],
            # 'https://data.gov.dk/concept/core/nsis/ial' => ['Substantial'],
            # 'https://data.gov.dk/concept/core/nsis/loa' => ['Substantial'],
            # 'https://data.gov.dk/model/core/eid/age' => ['78'],
            # 'https://data.gov.dk/model/core/eid/cprUuid' => ['81cf0ed2-e28d-45bd-a860-f093b2ddf1c9'],
            # 'https://data.gov.dk/model/core/eid/dateOfBirth' => ['28-08-1944'],
            # 'https://data.gov.dk/model/core/eid/email' => ['alexander@citizenlab.co'], # not present in personal attributes
            # 'https://data.gov.dk/model/core/eid/firstName' => ['Terje'],
            # 'https://data.gov.dk/model/core/eid/fullName' => ['Terje Hermansen'],
            # 'https://data.gov.dk/model/core/eid/lastName' => ['Hermansen'],
            # 'https://data.gov.dk/model/core/eid/professional/cvr' => ['93005620'],
            # 'https://data.gov.dk/model/core/eid/professional/orgName' => ['Testorganisation nr. 93005620'],
            # 'https://data.gov.dk/model/core/eid/professional/rid' => ['4294268104'],
            # 'https://data.gov.dk/model/core/eid/professional/uuid/persistent' => ['ec6ec845-958b-459a-bb8a-6adbdcd71b39'],
            # 'https://data.gov.dk/model/core/specVersion' => ['OIO-SAML-3.0']

            # Personal attributes:
            'https://data.gov.dk/concept/core/nsis/aal' => ['Substantial'],
            'https://data.gov.dk/concept/core/nsis/ial' => ['Substantial'],
            'https://data.gov.dk/concept/core/nsis/loa' => ['Substantial'],
            'https://data.gov.dk/model/core/eid/age' => ['78'],
            'https://data.gov.dk/model/core/eid/cprUuid' => ['81cf0ed2-e28d-45bd-a860-f093b2ddf1c9'],
            'https://data.gov.dk/model/core/eid/dateOfBirth' => ['28-08-1944'],
            'https://data.gov.dk/model/core/eid/firstName' => ['Terje'],
            'https://data.gov.dk/model/core/eid/fullName' => ['Terje Hermansen'],
            'https://data.gov.dk/model/core/eid/lastName' => ['Hermansen'],
            'https://data.gov.dk/model/core/eid/person/pid' => ['9208-2002-2-024271267078'],
            'https://data.gov.dk/model/core/specVersion' => ['OIO-SAML-3.0']
          })
        }
      }
    )
  end

  before do
    OmniAuth.config.test_mode = true
    OmniAuth.config.mock_auth[:nemlog_in] = saml_auth_response
    configuration = AppConfiguration.instance
    settings = configuration.settings
    settings['id_config'] = {
      allowed: true,
      enabled: true,
      id_methods: [{
        name: 'nemlog_in',
        environment: 'pre_production_integration',
        issuer: 'https://example.com',
        private_key: "-----BEGIN PRIVATE KEY-----\n123123\n-----END PRIVATE KEY-----",
        minimum_age: 15
      }]
    }
    configuration.save!
    # SSO values are only stored for fields the platform has.
    %w[municipality_code birthyear].each { |key| create(:custom_field, key: key) }
    host! 'example.org'
  end

  it 'successfully verifies a user' do
    cookies[AuthToken::Cookie::NAME] = token
    get '/auth/nemlog_in?verification=true&random-passthrough-param=somevalue&verification_pathname=/yipie'
    follow_redirect!

    expect(response).to redirect_to('/en/yipie?random-passthrough-param=somevalue&verification_success=true')

    expect(user.reload).to have_attributes({
      verified: true,
      first_name: 'Rudolphi',
      last_name: 'Raindeari'
    })
    expect(user.answer_for_key('municipality_code')).to be_nil
    expect(user.verifications.first).to have_attributes({
      method_name: 'nemlog_in',
      user_id: user.id,
      active: true,
      hashed_uid: Verification::VerificationService.new.send(:hashed_uid, saml_auth_response[:uid], 'nemlog_in')
    })
  end

  it "successfully verifies a user that hasn't completed her registration" do
    user.update!(registration_completed_at: nil)

    cookies[AuthToken::Cookie::NAME] = token
    get '/auth/nemlog_in?verification=true&verification_pathname=/yipie'
    follow_redirect!

    expect(response).to redirect_to('/en/yipie?verification_success=true')
    expect(user.reload).to have_attributes({
      verified: true
    })
  end

  it 'redirect to a path without an ending slash when no pathname is passed' do
    cookies[AuthToken::Cookie::NAME] = token
    get '/auth/nemlog_in?verification=true'
    follow_redirect!
    expect(response).to redirect_to('/en?verification_success=true')
  end

  # An email-less SSO account holding this identity is merged in rather than blocking
  # the verification. If that merge hits its own safety guard, the whole thing rolls
  # back, so the verification is still on the other account - which is what
  # 'taken' tells the user. It is reported rather than swallowed, because it means
  # a participation surface is missing from AccountMergeService::MOVES.
  it 'fails gracefully when the account holding the identity cannot be merged' do
    source = create(:user).tap do |u|
      u.update_columns(email: nil, password_digest: nil)
      create(:identity, user: u, provider: 'nemlog_in', uid: 'source-uid')
    end
    create(
      :verification,
      user: source,
      method_name: 'nemlog_in',
      hashed_uid: Verification::VerificationService.new.send(:hashed_uid, saml_auth_response[:uid], 'nemlog_in')
    )
    allow_any_instance_of(AccountMergeService)
      .to receive(:merge!).and_raise(AccountMergeService::IncompleteMergeError)
    allow(ErrorReporter).to receive(:report)

    cookies[AuthToken::Cookie::NAME] = token
    get '/auth/nemlog_in?verification=true&verification_pathname=/some-page'
    follow_redirect!

    expect(response).to redirect_to('/some-page?verification_error=true&error_code=taken')
    expect(ErrorReporter).to have_received(:report)
      .with(instance_of(AccountMergeService::IncompleteMergeError))
    # Rolled back: neither account changed hands.
    expect(user.reload.verified).to be false
    expect(source.reload.verifications.active.count).to eq 1
  end

  it 'fails when the cprUuid has already been used' do
    create(
      :verification,
      method_name: 'nemlog_in',
      hashed_uid: Verification::VerificationService.new.send(:hashed_uid, saml_auth_response[:uid], 'nemlog_in')
    )

    cookies[AuthToken::Cookie::NAME] = token
    get '/auth/nemlog_in?verification=true&verification_pathname=/some-page'
    follow_redirect!

    expect(response).to redirect_to('/some-page?verification_error=true&error_code=taken')
    expect(user.reload).to have_attributes({
      verified: false,
      first_name: 'Rudolphi',
      last_name: 'Raindeari'
    })
  end

  context "when validating user's age" do
    it 'does not verify a user under specified age limit' do
      saml_auth_response.extra.raw_info['https://data.gov.dk/model/core/eid/age'] = ['14']

      cookies[AuthToken::Cookie::NAME] = token
      get '/auth/nemlog_in?verification=true&verification_pathname=/en/some-page'
      follow_redirect!

      expect(response).to redirect_to('/en/some-page?verification_error=true&error_code=not_entitled_under_minimum_age')
      expect(user.reload).to have_attributes({
        verified: false
      })
    end

    it 'verifies a user over specified age limit' do
      saml_auth_response.extra.raw_info['https://data.gov.dk/model/core/eid/age'] = ['15']

      cookies[AuthToken::Cookie::NAME] = token
      get '/auth/nemlog_in?verification=true&random-passthrough-param=somevalue&verification_pathname=/some-page'
      follow_redirect!

      expect(response).to redirect_to('/en/some-page?random-passthrough-param=somevalue&verification_success=true')
      expect(user.reload).to have_attributes({
        verified: true
      })
    end
  end

  context 'when handling birthyear' do
    context 'when birthyear field is configured' do
      before do
        configuration = AppConfiguration.instance
        settings = configuration.settings
        settings['id_config']['id_methods'].first['birthyear_custom_field_key'] = 'birthyear'
        configuration.save!
      end

      it 'stores the birthyear in the custom field' do
        cookies[AuthToken::Cookie::NAME] = token
        get '/auth/nemlog_in?verification=true&verification_pathname=/some-page'
        follow_redirect!

        expect(user.reload.answer_for_key('birthyear')&.value).to eq(1944)
      end
    end

    context 'when birthyear field is not configured' do
      before do
        configuration = AppConfiguration.instance
        settings = configuration.settings
        settings['id_config']['id_methods'].first.delete('birthyear_custom_field_key')
        configuration.save!
      end

      it 'stores the birthyear in the custom field' do
        cookies[AuthToken::Cookie::NAME] = token
        get '/auth/nemlog_in?verification=true&verification_pathname=/some-page'
        follow_redirect!

        expect(user.reload.answer_for_key('birthyear')).to be_nil
      end
    end
  end

  context 'verifying and creating a new user' do
    let(:user) { nil }

    it 'creates a user with a unique ID and no email, then logs them in' do
      get '/auth/nemlog_in?sso_pathname=/en/whatever-page&other_param=123'
      follow_redirect!

      expect(response).to redirect_to('/en/whatever-page?other_param=123&sso_flow=signup&sso_success=true')
      expect(cookies[AuthToken::Cookie::NAME]).to be_present
      jwt_payload = JWT.decode(cookies[AuthToken::Cookie::NAME], nil, false).first
      expect(User.first.id).to eq jwt_payload['sub']
      expect(User.first.email).to be_nil
      expect(User.first.email_confirmed_at).to be_nil
      expect(User.first.first_name).to eq('Terje')
      expect(User.first.last_name).to eq('Hermansen')
      expect(User.first.verified).to be(true)
      expect(User.first.unique_code).to eq('9208-2002-2-024271267078')
    end

    it 'does not create a user or log them in if the user is under the minimum age' do
      saml_auth_response.extra.raw_info['https://data.gov.dk/model/core/eid/age'] = ['14']

      get '/auth/nemlog_in?sso_pathname=/en/whatever-page'
      follow_redirect!

      expect(response).to redirect_to('/en/whatever-page?error_code=not_entitled_under_minimum_age&authentication_error=true')
      expect(cookies[AuthToken::Cookie::NAME]).to be_nil
      expect(User.count).to eq 0
    end
  end

  context 'verifying and logging in a user' do
    let!(:user) { create(:user, first_name: 'Bob', last_name: 'Jelly', email: nil, unique_code: '9208-2002-2-024271267078') }

    it 'logs in a user without an email but does not update user with details from verification' do
      create(
        :verification,
        user: user,
        method_name: 'nemlog_in',
        hashed_uid: Verification::VerificationService.new.send(:hashed_uid, saml_auth_response[:uid], 'nemlog_in')
      )
      expect(User.first.first_name).to eq('Bob') # Check the user is created correctly

      get '/auth/nemlog_in?sso_pathname=/en/another-page&test_param=test'
      follow_redirect!

      expect(response).to redirect_to('/en/another-page?test_param=test&sso_flow=signin&sso_success=true')
      expect(cookies[AuthToken::Cookie::NAME]).to be_present
      jwt_payload = JWT.decode(cookies[AuthToken::Cookie::NAME], nil, false).first
      expect(User.first.id).to eq jwt_payload['sub']
      expect(User.first.first_name).to eq('Bob')
      expect(User.first.last_name).to eq('Jelly')
      expect(User.first.verified).to be(true)
      expect(User.first.unique_code).to eq('9208-2002-2-024271267078')
    end
  end

  context 'when the KKI location API is configured' do
    let(:cpr_number) { '1234567890' }
    let(:kki_uri) { 'http://api.example.com/' }
    let(:kki_request) { stub_request(:get, kki_uri + cpr_number) }
    let!(:stored_code) do
      create(
        :custom_field_answer,
        answerable: user,
        custom_field: CustomField.find_by(key: 'municipality_code'), value: '101'
      )
    end

    before do
      saml_auth_response.extra.raw_info['https://data.gov.dk/model/core/eid/cprNumber'] = [cpr_number]

      configuration = AppConfiguration.instance
      configuration.settings['id_config']['id_methods'].first['kki_uri'] = kki_uri
      configuration.save!

      allow(ErrorReporter).to receive(:report_msg)
    end

    context 'when verifying' do
      before { cookies[AuthToken::Cookie::NAME] = token }

      it 'refuses the verification when the lookup fails' do
        kki_request.to_return(status: 503)

        get '/auth/nemlog_in?verification=true&verification_pathname=/some-page'
        follow_redirect!

        expect(response).to redirect_to('/some-page?verification_error=true&error_code=not_entitled_service_error')
        expect(user.reload.verified).to be false
      end

      it 'refuses the verification when NemLog-in gives no CPR number' do
        saml_auth_response.extra.raw_info['https://data.gov.dk/model/core/eid/cprNumber'] = []

        get '/auth/nemlog_in?verification=true&verification_pathname=/some-page'
        follow_redirect!

        expect(response).to redirect_to('/some-page?verification_error=true&error_code=not_entitled_no_match')
        expect(ErrorReporter).to have_received(:report_msg).with('NemLog-in response without a CPR number')
      end

      it 'replaces the stored municipality code when the lookup succeeds' do
        kki_request.to_return(body: '{"cprMunicipalityCode": "751"}', headers: { 'Content-Type' => 'application/json' })

        get '/auth/nemlog_in?verification=true&verification_pathname=/some-page'
        follow_redirect!

        expect(user.reload.answer_for_key('municipality_code').value).to eq('751')
      end
    end

    context 'when signing in' do
      before do
        create(
          :verification,
          user: user,
          method_name: 'nemlog_in',
          hashed_uid: Verification::VerificationService.new.send(:hashed_uid, saml_auth_response[:uid], 'nemlog_in')
        )
      end

      it 'keeps the stored municipality code when the lookup fails' do
        kki_request.to_return(status: 503)

        get '/auth/nemlog_in?sso_pathname=/en/some-page'
        follow_redirect!

        expect(user.reload.answer_for_key('municipality_code').value).to eq('101')
      end

      it 'refuses the sign-in when the lookup fails' do
        kki_request.to_return(status: 503)

        get '/auth/nemlog_in?sso_pathname=/en/some-page'
        follow_redirect!

        expect(response).to redirect_to('/en/some-page?error_code=not_entitled_service_error&authentication_error=true')
        expect(cookies[AuthToken::Cookie::NAME]).to be_nil
      end

      it 'looks the code up once' do
        kki_request.to_return(body: '{"cprMunicipalityCode": "751"}', headers: { 'Content-Type' => 'application/json' })

        get '/auth/nemlog_in?sso_pathname=/en/some-page'
        follow_redirect!

        expect(kki_request).to have_been_requested.once
      end

      it 'does not store the lookup with the identity' do
        kki_request.to_return(body: '{"cprMunicipalityCode": "751"}', headers: { 'Content-Type' => 'application/json' })

        get '/auth/nemlog_in?sso_pathname=/en/some-page'
        follow_redirect!

        expect(user.identities.sole.auth_hash['extra']).not_to have_key(described_class::KKI_LOOKUP_KEY)
      end
    end

    context 'when signing up' do
      let(:user) { nil }
      let!(:stored_code) { nil }

      it 'does not create a user when the lookup fails' do
        kki_request.to_return(status: 503)

        get '/auth/nemlog_in?sso_pathname=/en/some-page'
        follow_redirect!

        expect(response).to redirect_to('/en/some-page?error_code=not_entitled_service_error&authentication_error=true')
        expect(User.count).to eq 0
      end
    end
  end
end
