# frozen_string_literal: true

require 'rails_helper'

# The check order of `/admin_api/v2`, with `GET /admin_api/v2/link` as the action.
#
# 1. Parse the token. Check `alg` and `typ`.            401 invalid_token
# 2. Find the caller and its key. Verify the signature. 401 invalid_token
# 3. Check `aud`, `exp` and `iat`.                      401 invalid_token
# 4. The caller must have the scope of the action.      403 scope_missing
# 5. The tenant rule, then the actor rule.              403 tenant_not_linked, actor_required
describe AdminApi::V2::BaseController do
  let(:compass) { add_service_caller(name: 'compass:test') }
  let(:compass_host) { 'city.compass.test' }
  let(:tenant) { Tenant.current } # the test tenant, example.org
  let(:token) { service_token(compass, tenant: tenant.id, sub: compass_host) }

  before { link_tenant_to(compass, tenant_host: compass_host) }

  def get_link(token, params: {}, headers: {})
    get '/admin_api/v2/link', params: params, headers: { 'Authorization' => "Bearer #{token}" }.merge(headers)
  end

  def expect_refusal(status, code)
    expect(response).to have_http_status(status)
    # The answer has the code and nothing else: it does not say why.
    expect(response.parsed_body).to eq('error' => { 'code' => code })
    expect(response.headers['Cache-Control']).to eq 'no-store'
  end

  it 'accepts a good token of a linked tenant' do
    get_link(token)

    expect(response).to have_http_status(:ok)
    expect(response.parsed_body.dig('tenant', 'id')).to eq tenant.id
    expect(response.headers['Cache-Control']).to eq 'no-store'
  end

  describe 'step 1: the token, `alg` and `typ`' do
    it 'refuses a call with no token' do
      get '/admin_api/v2/link'

      expect_refusal(:unauthorized, 'invalid_token')
    end

    it 'refuses a header that is not a bearer token' do
      [token, "Basic #{token}", 'Bearer', 'Bearer not.a.token', "Bearer #{token} more"].each do |value|
        get '/admin_api/v2/link', headers: { 'Authorization' => value }

        expect_refusal(:unauthorized, 'invalid_token')
      end
    end

    it 'refuses the static token of the routes with no version' do
      [ENV.fetch('ADMIN_API_TOKEN'), "Bearer #{ENV.fetch('ADMIN_API_TOKEN')}"].each do |value|
        get '/admin_api/v2/link', headers: { 'Authorization' => value }

        expect_refusal(:unauthorized, 'invalid_token')
      end
    end

    it 'refuses the algorithm `none`' do
      now = Time.now.to_i
      claims = { iss: compass.name, aud: AdminApi::ServiceTokens.own_name, iat: now, exp: now + 60, tenant: tenant.id, sub: compass_host }
      get_link JWT.encode(claims, nil, 'none', { typ: AdminApi::ServiceTokens::TYP, kid: compass.key_id })

      expect_refusal(:unauthorized, 'invalid_token')
    end

    it 'refuses HS256 with the public key as the secret' do
      now = Time.now.to_i
      claims = { iss: compass.name, aud: AdminApi::ServiceTokens.own_name, iat: now, exp: now + 60, tenant: tenant.id, sub: compass_host }
      secret = compass.private_key.public_to_pem
      get_link JWT.encode(claims, secret, 'HS256', { typ: AdminApi::ServiceTokens::TYP, kid: compass.key_id })

      expect_refusal(:unauthorized, 'invalid_token')
    end

    it 'refuses another `typ`' do
      get_link service_token(compass, tenant: tenant.id, sub: compass_host, header: { typ: 'JWT' })

      expect_refusal(:unauthorized, 'invalid_token')
    end
  end

  describe 'step 2: the caller, the key and the signature' do
    it 'refuses each call when the registry is empty' do
      stub_service_caller_registry({})
      get_link(token)

      expect_refusal(:unauthorized, 'invalid_token')
    end

    it 'refuses a caller that is not in the registry' do
      get_link service_token(compass, tenant: tenant.id, sub: compass_host, claims: { iss: 'compass:unknown' })

      expect_refusal(:unauthorized, 'invalid_token')
    end

    it 'refuses a key id that the caller does not have' do
      get_link service_token(compass, tenant: tenant.id, sub: compass_host, header: { kid: 'other' })

      expect_refusal(:unauthorized, 'invalid_token')
    end

    it 'refuses a token that another key signed' do
      intruder = ServiceTokenHelper::TestCaller.new(
        name: compass.name, key_id: compass.key_id, private_key: OpenSSL::PKey::EC.generate('prime256v1')
      )
      get_link service_token(intruder, tenant: tenant.id, sub: compass_host)

      expect_refusal(:unauthorized, 'invalid_token')
    end

    it 'refuses a token with a changed claim' do
      other = create(:tenant)
      segments = token.split('.')
      claims = JSON.parse(Base64.urlsafe_decode64(segments[1])).merge('tenant' => other.id)
      segments[1] = Base64.urlsafe_encode64(claims.to_json, padding: false)
      get_link segments.join('.')

      expect_refusal(:unauthorized, 'invalid_token')
    end
  end

  describe 'step 3: `aud`, `exp` and `iat`' do
    it 'refuses a token for another receiver' do
      get_link service_token(compass, tenant: tenant.id, sub: compass_host, claims: { aud: 'engage:another-cluster' })

      expect_refusal(:unauthorized, 'invalid_token')
    end

    it 'refuses a token for a Compass deployment' do
      get_link service_token(compass, tenant: tenant.id, sub: compass_host, claims: { aud: compass.name })

      expect_refusal(:unauthorized, 'invalid_token')
    end

    it 'refuses an expired token' do
      get_link service_token(compass, tenant: tenant.id, sub: compass_host, now: 61.seconds.ago.to_i)

      expect_refusal(:unauthorized, 'invalid_token')
    end

    it 'refuses a token that is more than 30 seconds ahead of the clock' do
      get_link service_token(compass, tenant: tenant.id, sub: compass_host, now: 40.seconds.from_now.to_i)

      expect_refusal(:unauthorized, 'invalid_token')
    end

    it 'refuses a token with a life of more than 120 seconds' do
      get_link service_token(compass, tenant: tenant.id, sub: compass_host, claims: { exp: 10.minutes.from_now.to_i })

      expect_refusal(:unauthorized, 'invalid_token')
    end

    it 'accepts a token again after it was used: there is no replay store' do
      2.times { get_link(token) }

      expect(response).to have_http_status(:ok)
    end
  end

  describe 'step 4: the scope' do
    it 'refuses a caller without the scope `link`' do
      other = add_service_caller(name: 'compass:other', scopes: %w[something_else])
      link_tenant_to(other, tenant_host: compass_host)
      get_link service_token(other, tenant: tenant.id, sub: compass_host)

      expect_refusal(:forbidden, 'scope_missing')
    end

    it 'refuses a caller with no scopes' do
      other = add_service_caller(name: 'compass:other', scopes: [])
      link_tenant_to(other, tenant_host: compass_host)
      get_link service_token(other, tenant: tenant.id, sub: compass_host)

      expect_refusal(:forbidden, 'scope_missing')
    end

    it 'never takes a scope from the token' do
      other = add_service_caller(name: 'compass:other', scopes: [])
      link_tenant_to(other, tenant_host: compass_host)
      get_link service_token(other, tenant: tenant.id, sub: compass_host, claims: { scope: 'link', scopes: %w[link] })

      expect_refusal(:forbidden, 'scope_missing')
    end

    it 'refuses an action that declares no scope' do
      allow(AdminApi::V2::LinksController).to receive(:action_scopes).and_return({})
      get_link(token)

      expect_refusal(:forbidden, 'scope_missing')
    end

    it 'checks the scope before the tenant rule' do
      other = add_service_caller(name: 'compass:other', scopes: [])
      get_link service_token(other, tenant: SecureRandom.uuid, sub: compass_host)

      expect_refusal(:forbidden, 'scope_missing')
    end
  end

  describe 'step 5: the tenant rule `linked`' do
    it 'refuses a tenant with no link' do
      config = AppConfiguration.instance
      config.settings['compass'] = { 'allowed' => false, 'enabled' => false }
      config.save!
      get_link(token)

      expect_refusal(:forbidden, 'tenant_not_linked')
    end

    it 'refuses a link that names another `sub`' do
      get_link service_token(compass, tenant: tenant.id, sub: 'other-city.compass.test')

      expect_refusal(:forbidden, 'tenant_not_linked')
    end

    it 'refuses a link that names another caller' do
      other = add_service_caller(name: 'compass:other')
      get_link service_token(other, tenant: tenant.id, sub: compass_host)

      expect_refusal(:forbidden, 'tenant_not_linked')
    end

    it 'refuses when the feature is allowed and not enabled' do
      SettingsService.new.deactivate_feature!('compass')
      get_link(token)

      expect_refusal(:forbidden, 'tenant_not_linked')
    end

    it 'refuses when the feature is enabled and not allowed' do
      config = AppConfiguration.instance
      config.settings['compass']['allowed'] = false
      config.save!
      get_link(token)

      expect_refusal(:forbidden, 'tenant_not_linked')
    end

    it 'refuses an unknown tenant id with the same answer' do
      get_link service_token(compass, tenant: SecureRandom.uuid, sub: compass_host)
      expect_refusal(:forbidden, 'tenant_not_linked')

      get_link service_token(compass, tenant: 'not-a-uuid', sub: compass_host)
      expect_refusal(:forbidden, 'tenant_not_linked')
    end

    it 'refuses a deleted tenant' do
      other = create(:tenant)
      link_tenant_to(compass, tenant_host: compass_host, tenant: other)
      other.update!(deleted_at: Time.zone.now)
      get_link service_token(compass, tenant: other.id, sub: compass_host)

      expect_refusal(:forbidden, 'tenant_not_linked')
    end

    it 'refuses a token with no `tenant` or no `sub`' do
      get_link service_token(compass, sub: compass_host)
      expect_refusal(:forbidden, 'tenant_not_linked')

      get_link service_token(compass, tenant: tenant.id)
      expect_refusal(:forbidden, 'tenant_not_linked')
    end

    it 'refuses a link with empty values' do
      config = AppConfiguration.instance
      config.settings['compass'].merge!('caller' => '', 'tenant_host' => '')
      config.save!
      get_link service_token(compass, tenant: tenant.id, sub: '')

      expect_refusal(:forbidden, 'tenant_not_linked')
    end

    context 'with a second tenant that is not linked' do
      let!(:other) { create(:tenant) }

      it 'refuses the other tenant' do
        get_link service_token(compass, tenant: other.id, sub: compass_host)

        expect_refusal(:forbidden, 'tenant_not_linked')
      end

      it 'takes the tenant from the token: a parameter and a header cannot select the other tenant' do
        get_link(token, params: { tenant_id: other.id, tenant: other.id }, headers: { 'tenant' => other.id, 'X-Tenant-Host' => other.host })

        expect(response).to have_http_status(:ok)
        expect(response.parsed_body['tenant']).to include('id' => tenant.id, 'host' => tenant.host)
      end

      it 'takes the tenant from the token: a parameter and a header cannot select the linked tenant' do
        get_link(
          service_token(compass, tenant: other.id, sub: compass_host),
          params: { tenant_id: tenant.id }, headers: { 'tenant' => tenant.id, 'X-Tenant-Host' => tenant.host }
        )

        expect_refusal(:forbidden, 'tenant_not_linked')
      end

      it 'runs the action in the tenant of the token, also when the host of the request is another tenant' do
        link_tenant_to(compass, tenant_host: 'other.compass.test', tenant: other)
        host! tenant.host
        get_link service_token(compass, tenant: other.id, sub: 'other.compass.test')

        expect(response).to have_http_status(:ok)
        expect(response.parsed_body['tenant']).to include('id' => other.id, 'host' => other.host, 'name' => other.name)
      end
    end
  end

  describe 'step 5: the tenant rule `any` and the actor rule' do
    let(:staff) { add_service_caller(name: 'staff:test', tenants: 'any', actor: 'required') }
    let(:actor) { { type: 'user', email: 'staff@example.com', name: 'Staff Member' } }

    before { SettingsService.new.deactivate_feature!('compass') }

    it 'accepts a tenant with no link when the token names a user' do
      get_link service_token(staff, tenant: tenant.id, claims: { act: actor })

      expect(response).to have_http_status(:ok)
      expect(response.parsed_body.dig('tenant', 'id')).to eq tenant.id
    end

    it 'refuses a token with no actor' do
      get_link service_token(staff, tenant: tenant.id)

      expect_refusal(:forbidden, 'actor_required')
    end

    it 'refuses an actor that is not a user with an email address' do
      [{ type: 'system', name: 'Scheduler' }, { type: 'user', name: 'No Email' }, { type: 'user', email: '' }, 'staff@example.com'].each do |act|
        get_link service_token(staff, tenant: tenant.id, claims: { act: act })

        expect_refusal(:forbidden, 'actor_required')
      end
    end

    it 'refuses a token with no tenant: each action runs in a tenant' do
      get_link service_token(staff, claims: { act: actor })

      expect_refusal(:forbidden, 'tenant_not_linked')
    end

    it 'does not ask an actor of a caller without the actor rule' do
      link_tenant_to(compass, tenant_host: compass_host)
      get_link(token)

      expect(response).to have_http_status(:ok)
    end
  end

  describe 'the log' do
    before { allow(Rails.logger).to receive(:warn).and_call_original }

    it 'gets the reason and the `jti` of a refused token' do
      get_link service_token(compass, tenant: tenant.id, sub: compass_host, claims: { aud: 'engage:elsewhere', jti: 'jti-of-this-call' })

      expect_refusal(:unauthorized, 'invalid_token')
      expect(Rails.logger).to have_received(:warn)
        .with(a_string_including('code=invalid_token', 'aud is not this receiver', 'jti-of-this-call'))
    end

    it 'gets the reason and the `jti` of a refused tenant' do
      get_link service_token(compass, tenant: tenant.id, sub: 'other-city.compass.test', claims: { jti: 'jti-of-this-call' })

      expect_refusal(:forbidden, 'tenant_not_linked')
      expect(Rails.logger).to have_received(:warn)
        .with(a_string_including('code=tenant_not_linked', 'compass:test', 'jti-of-this-call'))
    end

    it 'keeps an unverified `jti` on one line' do
      get_link service_token(compass, tenant: tenant.id, sub: compass_host, claims: { aud: 'x', jti: "a\nforged line" })

      expect(Rails.logger).to have_received(:warn).with(satisfy { |line| line.exclude?("\n") && line.include?('a\nforged line') })
    end
  end

  describe 'the activity channel' do
    it 'is `admin_api` for the request' do
      allow(Current).to receive(:activity_channel=).and_call_original
      get_link(token)

      expect(Current).to have_received(:activity_channel=).with('admin_api')
    end

    it 'is a valid channel of an activity' do
      activity = build(:activity, channel: AdminApi::V2::BaseController::ACTIVITY_CHANNEL)

      expect(activity).to be_valid
    end
  end

  describe 'a record that does not exist' do
    it 'answers 404 in the error form of the admin API' do
      allow(AppConfiguration).to receive(:instance).and_wrap_original do |original|
        # The link check reads the configuration first. The action reads it after that.
        raise ActiveRecord::RecordNotFound if caller.any? { |line| line.include?('links_controller') }

        original.call
      end
      get_link(token)

      expect(response).to have_http_status(:not_found)
      expect(response.parsed_body).to eq('error' => { 'code' => 'not_found' })
      expect(response.headers['Cache-Control']).to eq 'no-store'
    end
  end

  describe 'a path that does not exist' do
    it 'answers 404 with no-store' do
      get '/admin_api/v2/projects', headers: { 'Authorization' => "Bearer #{token}" }

      expect(response).to have_http_status(:not_found)
      expect(response.parsed_body).to eq('error' => { 'code' => 'not_found' })
      expect(response.headers['Cache-Control']).to eq 'no-store'
    end

    it 'answers 404 for another method on a path that exists' do
      post '/admin_api/v2/link', headers: { 'Authorization' => "Bearer #{token}" }

      expect(response).to have_http_status(:not_found)
      expect(response.headers['Cache-Control']).to eq 'no-store'
    end
  end
end
