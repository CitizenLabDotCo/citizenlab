# frozen_string_literal: true

# Helpers for specs of `/admin_api/v2`: a registry of callers with new key
# pairs, and signed service tokens.
module ServiceTokenHelper
  TestCaller = Struct.new(:name, :key_id, :private_key, keyword_init: true)

  # @return [TestCaller] give it to #service_token to sign a token
  def add_service_caller(name: 'compass:test', key_id: 'test-1')
    private_key = OpenSSL::PKey::EC.generate('prime256v1')
    @service_caller_entries ||= {}
    @service_caller_entries[name] = { 'keys' => { key_id => private_key.public_to_pem } }
    stub_service_caller_registry(@service_caller_entries)

    TestCaller.new(name: name, key_id: key_id, private_key: private_key)
  end

  # @param entries [Hash] caller name => entry, in the form of ADMIN_API_CALLERS
  def stub_service_caller_registry(entries)
    registry = AdminApi::ServiceTokens::Registry.new(entries)
    allow(AdminApi::ServiceTokens::Registry).to receive(:current).and_return(registry)
    registry
  end

  # In `claims` and `header`, a nil value removes the claim or the field.
  def service_token(test_caller, tenant: nil, sub: nil, claims: {}, header: {}, now: Time.now.to_i)
    payload = {
      'iss' => test_caller.name,
      'aud' => AdminApi::ServiceTokens::AUDIENCE,
      'iat' => now,
      'exp' => now + 60,
      'jti' => SecureRandom.uuid,
      'tenant' => tenant,
      'sub' => sub
    }.merge(claims.stringify_keys).compact

    fields = {
      'typ' => AdminApi::ServiceTokens::TYP,
      'kid' => test_caller.key_id
    }.merge(header.stringify_keys).compact

    JWT.encode(payload, test_caller.private_key, AdminApi::ServiceTokens::ALGORITHM, fields)
  end

  # The link data that Go Vocal writes through Admin HQ.
  def link_tenant_to_compass(tenant_host:, tenant: Tenant.current)
    tenant.switch do
      SettingsService.new.activate_feature!('compass', settings: { 'tenant_host' => tenant_host })
    end
  end
end

RSpec.configure do |config|
  config.include ServiceTokenHelper
end
