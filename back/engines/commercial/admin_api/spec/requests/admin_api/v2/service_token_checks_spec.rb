# frozen_string_literal: true

require 'rails_helper'

# The token checks of `/admin_api/v2`, with `GET /admin_api/v2/tenants/:id` as the action.
describe AdminApi::V2::BaseController do
  let!(:compass) { add_service_caller(name: 'compass:test') }
  let(:compass_host) { 'city.compass.test' }
  let(:tenant) { Tenant.current } # the test tenant, example.org
  let(:token) { service_token(compass, tenant: tenant.id, sub: compass_host) }
  let(:path) { "/admin_api/v2/tenants/#{tenant.id}" }

  before { link_tenant_to_compass(tenant_host: compass_host) }

  def get_tenant(token, id: tenant.id, params: {}, headers: {})
    get "/admin_api/v2/tenants/#{id}", params: params, headers: { 'Authorization' => "Bearer #{token}" }.merge(headers)
  end

  def expect_refusal(status, code)
    expect(response).to have_http_status(status)
    expect(response.parsed_body).to eq('error' => { 'code' => code })
    expect(response.headers['Cache-Control']).to eq 'no-store'
  end

  it 'accepts a good token of a linked tenant' do
    get_tenant(token)

    expect(response).to have_http_status(:ok)
    expect(response.parsed_body.dig('tenant', 'id')).to eq tenant.id
    expect(response.headers['Cache-Control']).to eq 'no-store'
  end

  describe 'the token, `alg` and `typ`' do
    it 'refuses a call with no token' do
      get path

      expect_refusal(:unauthorized, 'invalid_token')
    end

    it 'refuses a header that is not a bearer token' do
      [token, "Basic #{token}", 'Bearer', 'Bearer not.a.token', "Bearer #{token} more"].each do |value|
        get path, headers: { 'Authorization' => value }

        expect_refusal(:unauthorized, 'invalid_token')
      end
    end

    it 'refuses the static token of the routes with no version' do
      [ENV.fetch('ADMIN_API_TOKEN'), "Bearer #{ENV.fetch('ADMIN_API_TOKEN')}"].each do |value|
        get path, headers: { 'Authorization' => value }

        expect_refusal(:unauthorized, 'invalid_token')
      end
    end

    it 'refuses the algorithm `none`' do
      now = Time.now.to_i
      claims = { iss: compass.name, aud: AdminApi::ServiceTokens::AUDIENCE, iat: now, exp: now + 60, tenant: tenant.id, sub: compass_host }
      get_tenant JWT.encode(claims, nil, 'none', { typ: AdminApi::ServiceTokens::TYP, kid: compass.key_id })

      expect_refusal(:unauthorized, 'invalid_token')
    end

    it 'refuses HS256 with the public key as the secret' do
      now = Time.now.to_i
      claims = { iss: compass.name, aud: AdminApi::ServiceTokens::AUDIENCE, iat: now, exp: now + 60, tenant: tenant.id, sub: compass_host }
      secret = compass.private_key.public_to_pem
      get_tenant JWT.encode(claims, secret, 'HS256', { typ: AdminApi::ServiceTokens::TYP, kid: compass.key_id })

      expect_refusal(:unauthorized, 'invalid_token')
    end

    it 'refuses another `typ`' do
      get_tenant service_token(compass, tenant: tenant.id, sub: compass_host, header: { typ: 'JWT' })

      expect_refusal(:unauthorized, 'invalid_token')
    end
  end

  describe 'the caller, the key and the signature' do
    it 'refuses each call when the registry is empty' do
      stub_service_caller_registry({})
      get_tenant(token)

      expect_refusal(:unauthorized, 'invalid_token')
    end

    it 'refuses a caller that is not in the registry' do
      get_tenant service_token(compass, tenant: tenant.id, sub: compass_host, claims: { iss: 'compass:unknown' })

      expect_refusal(:unauthorized, 'invalid_token')
    end

    it 'refuses a key id that the caller does not have' do
      get_tenant service_token(compass, tenant: tenant.id, sub: compass_host, header: { kid: 'other' })

      expect_refusal(:unauthorized, 'invalid_token')
    end

    it 'refuses a token that another key signed' do
      intruder = ServiceTokenHelper::TestCaller.new(
        name: compass.name, key_id: compass.key_id, private_key: OpenSSL::PKey::EC.generate('prime256v1')
      )
      get_tenant service_token(intruder, tenant: tenant.id, sub: compass_host)

      expect_refusal(:unauthorized, 'invalid_token')
    end

    it 'refuses a token with a changed claim' do
      other = create(:tenant)
      segments = token.split('.')
      claims = JSON.parse(Base64.urlsafe_decode64(segments[1])).merge('tenant' => other.id)
      segments[1] = Base64.urlsafe_encode64(claims.to_json, padding: false)
      get_tenant segments.join('.')

      expect_refusal(:unauthorized, 'invalid_token')
    end
  end

  describe '`aud`, `exp` and `iat`' do
    it 'refuses each audience that is not exactly `engage`' do
      ['compass', "engage:#{CL2_CLUSTER}", ['engage'], compass.name].each do |aud|
        get_tenant service_token(compass, tenant: tenant.id, sub: compass_host, claims: { aud: aud })

        expect_refusal(:unauthorized, 'invalid_token')
      end
    end

    it 'refuses a token with no audience' do
      get_tenant service_token(compass, tenant: tenant.id, sub: compass_host, claims: { aud: nil })

      expect_refusal(:unauthorized, 'invalid_token')
    end

    it 'refuses an expired token' do
      get_tenant service_token(compass, tenant: tenant.id, sub: compass_host, now: 61.seconds.ago.to_i)

      expect_refusal(:unauthorized, 'invalid_token')
    end

    it 'refuses a token that is more than 30 seconds ahead of the clock' do
      get_tenant service_token(compass, tenant: tenant.id, sub: compass_host, now: 40.seconds.from_now.to_i)

      expect_refusal(:unauthorized, 'invalid_token')
    end

    it 'refuses a token with a life of more than 120 seconds' do
      get_tenant service_token(compass, tenant: tenant.id, sub: compass_host, claims: { exp: 10.minutes.from_now.to_i })

      expect_refusal(:unauthorized, 'invalid_token')
    end

    it 'accepts a token again after it was used: there is no replay store' do
      2.times { get_tenant(token) }

      expect(response).to have_http_status(:ok)
    end
  end

  describe 'the tenant of the token' do
    let(:staff) { add_service_caller(name: 'staff:test') }

    it 'refuses a token with no claim `tenant`' do
      get_tenant service_token(compass, sub: compass_host)
      expect_refusal(:forbidden, 'tenant_not_linked')

      get_tenant service_token(compass, sub: compass_host, claims: { tenant: '' })
      expect_refusal(:forbidden, 'tenant_not_linked')

      get_tenant service_token(compass, sub: compass_host, claims: { tenant: [tenant.id] })
      expect_refusal(:forbidden, 'tenant_not_linked')

      get_tenant service_token(staff)
      expect_refusal(:forbidden, 'tenant_not_linked')
    end

    it 'refuses an unknown tenant id with the same answer' do
      unknown = SecureRandom.uuid
      get_tenant service_token(compass, tenant: unknown, sub: compass_host), id: unknown
      expect_refusal(:forbidden, 'tenant_not_linked')

      get_tenant service_token(staff, tenant: unknown), id: unknown
      expect_refusal(:forbidden, 'tenant_not_linked')

      get_tenant service_token(compass, tenant: 'not-a-uuid', sub: compass_host), id: 'not-a-uuid'
      expect_refusal(:forbidden, 'tenant_not_linked')
    end

    it 'refuses a deleted tenant' do
      other = create(:tenant)
      link_tenant_to_compass(tenant_host: compass_host, tenant: other)
      other.update!(deleted_at: Time.zone.now)

      get_tenant service_token(compass, tenant: other.id, sub: compass_host), id: other.id
      expect_refusal(:forbidden, 'tenant_not_linked')

      get_tenant service_token(staff, tenant: other.id), id: other.id
      expect_refusal(:forbidden, 'tenant_not_linked')
    end

    describe 'of a Compass caller' do
      it 'refuses a tenant with no link' do
        config = AppConfiguration.instance
        config.settings['compass'] = { 'allowed' => false, 'enabled' => false }
        config.save!
        get_tenant(token)

        expect_refusal(:forbidden, 'tenant_not_linked')
      end

      it 'refuses a link that names another `sub`' do
        get_tenant service_token(compass, tenant: tenant.id, sub: 'other-city.compass.test')

        expect_refusal(:forbidden, 'tenant_not_linked')
      end

      it 'refuses a token with no `sub`' do
        get_tenant service_token(compass, tenant: tenant.id)

        expect_refusal(:forbidden, 'tenant_not_linked')
      end

      it 'refuses when the feature is allowed and not enabled' do
        SettingsService.new.deactivate_feature!('compass')
        get_tenant(token)

        expect_refusal(:forbidden, 'tenant_not_linked')
      end

      it 'refuses when the feature is enabled and not allowed' do
        config = AppConfiguration.instance
        config.settings['compass']['allowed'] = false
        config.save!
        get_tenant(token)

        expect_refusal(:forbidden, 'tenant_not_linked')
      end

      it 'refuses an empty `sub`, also when the link has an empty value' do
        config = AppConfiguration.instance
        config.settings['compass']['tenant_host'] = ''
        config.save!
        get_tenant service_token(compass, tenant: tenant.id, sub: '')

        expect_refusal(:forbidden, 'tenant_not_linked')
      end

      it 'refuses a `sub` that is not a string' do
        get_tenant service_token(compass, tenant: tenant.id, claims: { sub: [compass_host] })
        expect_refusal(:forbidden, 'tenant_not_linked')

        get_tenant service_token(compass, tenant: tenant.id, claims: { sub: { host: compass_host } })
        expect_refusal(:forbidden, 'tenant_not_linked')
      end

      # The host decides, the deployment of Compass does not.
      it 'accepts a second Compass caller that sends the `sub` of the link' do
        other = add_service_caller(name: 'compass:other')
        get_tenant service_token(other, tenant: tenant.id, sub: compass_host)

        expect(response).to have_http_status(:ok)
      end

      it 'refuses a caller with the name `compass` and no `sub`' do
        get_tenant service_token(add_service_caller(name: 'compass'), tenant: tenant.id)

        expect_refusal(:forbidden, 'tenant_not_linked')
      end

      it 'accepts a token with or without `act`' do
        get_tenant service_token(compass, tenant: tenant.id, sub: compass_host, claims: { act: nil })
        expect(response).to have_http_status(:ok)

        get_tenant service_token(compass, tenant: tenant.id, sub: compass_host, claims: { act: { type: 'system', name: 'Scheduler' } })
        expect(response).to have_http_status(:ok)
      end
    end

    describe 'of a caller of a kind with no rule' do
      def unlink_tenant
        config = AppConfiguration.instance
        config.settings['compass'] = { 'allowed' => false, 'enabled' => false }
        config.save!
      end

      it 'accepts a token with no `sub` for a tenant with a link' do
        get_tenant service_token(staff, tenant: tenant.id)

        expect(response).to have_http_status(:ok)
        expect(response.parsed_body.dig('tenant', 'id')).to eq tenant.id
      end

      it 'accepts a token with no `sub` for a tenant with no link' do
        unlink_tenant
        get_tenant service_token(staff, tenant: tenant.id)

        expect(response).to have_http_status(:ok)
        expect(response.parsed_body.dig('tenant', 'id')).to eq tenant.id
      end

      it 'accepts a `sub` that is not the link' do
        get_tenant service_token(staff, tenant: tenant.id, sub: 'someone@staff.test')
        expect(response).to have_http_status(:ok)

        unlink_tenant
        get_tenant service_token(staff, tenant: tenant.id, sub: compass_host)
        expect(response).to have_http_status(:ok)
      end

      it 'takes the kind from the part of the name before the first `:`' do
        get_tenant service_token(add_service_caller(name: 'staff:compass:test'), tenant: tenant.id)
        expect(response).to have_http_status(:ok)

        get_tenant service_token(add_service_caller(name: 'compass-staff'), tenant: tenant.id)
        expect(response).to have_http_status(:ok)
      end
    end

    context 'with a second tenant that is not linked' do
      let!(:other) { create(:tenant) }

      it 'refuses the other tenant for the `sub` of the linked tenant' do
        get_tenant service_token(compass, tenant: other.id, sub: compass_host), id: other.id

        expect_refusal(:forbidden, 'tenant_not_linked')
      end

      it 'refuses a tenant id in the path that is not the tenant of the token' do
        get_tenant(token, id: other.id)
        expect_refusal(:forbidden, 'tenant_not_linked')

        get_tenant service_token(staff, tenant: tenant.id), id: other.id
        expect_refusal(:forbidden, 'tenant_not_linked')

        get_tenant service_token(staff, tenant: other.id), id: tenant.id
        expect_refusal(:forbidden, 'tenant_not_linked')
      end

      it 'refuses a tenant id in the path with another form' do
        [tenant.id.upcase, tenant.host, "#{tenant.id}x"].each do |id|
          get_tenant(token, id: id)

          expect_refusal(:forbidden, 'tenant_not_linked')
        end
      end

      it 'takes the tenant from the token: a parameter and a header cannot select the other tenant' do
        get_tenant(token, params: { tenant_id: other.id, tenant: other.id }, headers: { 'tenant' => other.id, 'X-Tenant-Host' => other.host })

        expect(response).to have_http_status(:ok)
        expect(response.parsed_body['tenant']).to include('id' => tenant.id, 'host' => tenant.host)
      end

      it 'takes the tenant from the token: a parameter and a header cannot select the linked tenant' do
        get_tenant(
          service_token(compass, tenant: other.id, sub: compass_host),
          id: other.id, params: { tenant_id: tenant.id }, headers: { 'tenant' => tenant.id, 'X-Tenant-Host' => tenant.host }
        )

        expect_refusal(:forbidden, 'tenant_not_linked')
      end

      it 'takes the tenant from the token: a parameter `id` cannot replace the id in the path' do
        get_tenant(token, id: other.id, params: { id: tenant.id })

        expect_refusal(:forbidden, 'tenant_not_linked')
      end

      it 'runs the action in the tenant of the token, also when the host of the request is another tenant' do
        link_tenant_to_compass(tenant_host: 'other.compass.test', tenant: other)
        host! tenant.host
        get_tenant service_token(compass, tenant: other.id, sub: 'other.compass.test'), id: other.id

        expect(response).to have_http_status(:ok)
        expect(response.parsed_body['tenant']).to include('id' => other.id, 'host' => other.host, 'name' => other.name)
      end
    end
  end

  describe 'the log' do
    before { allow(Rails.logger).to receive(:warn).and_call_original }

    it 'gets the reason and the `jti` of a refused token' do
      get_tenant service_token(compass, tenant: tenant.id, sub: compass_host, claims: { aud: 'compass', jti: 'jti-of-this-call' })

      expect_refusal(:unauthorized, 'invalid_token')
      expect(Rails.logger).to have_received(:warn)
        .with(a_string_including('code=invalid_token', 'aud is not this receiver', 'jti-of-this-call'))
    end

    it 'gets the reason and the `jti` of a refused tenant' do
      get_tenant service_token(compass, tenant: tenant.id, sub: 'other-city.compass.test', claims: { jti: 'jti-of-this-call' })

      expect_refusal(:forbidden, 'tenant_not_linked')
      expect(Rails.logger).to have_received(:warn)
        .with(a_string_including('code=tenant_not_linked', 'the rule of the caller refuses the tenant', 'compass:test', 'jti-of-this-call'))
    end

    it 'gets the reason of a refused tenant id in the path' do
      get_tenant(token, id: SecureRandom.uuid)

      expect_refusal(:forbidden, 'tenant_not_linked')
      expect(Rails.logger).to have_received(:warn)
        .with(a_string_including('code=tenant_not_linked', 'the tenant id in the path is not the tenant of the token'))
    end

    it 'keeps an unverified `jti` on one line' do
      get_tenant service_token(compass, tenant: tenant.id, sub: compass_host, claims: { aud: 'x', jti: "a\nforged line" })

      expect(Rails.logger).to have_received(:warn).with(satisfy { |line| line.exclude?("\n") && line.include?('a\nforged line') })
    end
  end

  describe 'the activity channel' do
    it 'is `admin_api` for the request' do
      allow(Current).to receive(:activity_channel=).and_call_original
      get_tenant(token)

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
        # Raise only in the action: the link check reads the configuration before it.
        raise ActiveRecord::RecordNotFound if caller.any? { |line| line.include?('v2/tenants_controller') }

        original.call
      end
      get_tenant(token)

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
      post path, headers: { 'Authorization' => "Bearer #{token}" }

      expect(response).to have_http_status(:not_found)
      expect(response.headers['Cache-Control']).to eq 'no-store'
    end

    it 'has no route `link`, no list of tenants and no route below a tenant' do
      ['/admin_api/v2/link', '/admin_api/v2/tenants', "#{path}/settings"].each do |old_path|
        get old_path, headers: { 'Authorization' => "Bearer #{token}" }

        expect(response).to have_http_status(:not_found)
        expect(response.parsed_body).to eq('error' => { 'code' => 'not_found' })
      end
    end
  end
end
