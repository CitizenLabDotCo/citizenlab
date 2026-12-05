# frozen_string_literal: true

# Helpers for specs of `/admin_api/v2`: a registry of callers for the example,
# and signed service tokens. Each caller gets a new key pair. No key of a real
# service is used.
module ServiceTokenHelper
  TestCaller = Struct.new(:name, :key_id, :private_key, keyword_init: true)

  # Adds a caller to the registry of the example.
  #
  # @return [TestCaller] give it to #service_token to sign a token
  def add_service_caller(name: 'compass:test', key_id: 'test-1', scopes: %w[link], tenants: 'linked', actor: nil)
    private_key = OpenSSL::PKey::EC.generate('prime256v1')
    @service_caller_entries ||= {}
    @service_caller_entries[name] = {
      'keys' => { key_id => private_key.public_to_pem },
      'scopes' => scopes,
      'tenants' => tenants,
      'actor' => actor
    }.compact
    stub_service_caller_registry(@service_caller_entries)

    TestCaller.new(name: name, key_id: key_id, private_key: private_key)
  end

  # Replaces the registry of the process (the variable ADMIN_API_CALLERS).
  #
  # @param entries [Hash] caller name => entry, in the form of the variable
  def stub_service_caller_registry(entries)
    registry = AdminApi::ServiceTokens::Registry.new(entries)
    allow(AdminApi::ServiceTokens::Registry).to receive(:current).and_return(registry)
    registry
  end

  # Signs a service token as the given caller.
  #
  # @param test_caller [TestCaller]
  # @param tenant [String, nil] the claim `tenant`: the id of the tenant on our side
  # @param sub [String, nil] the claim `sub`: the tenant on the side of the caller
  # @param claims [Hash] claims to add or to replace. A nil value removes a claim.
  # @param header [Hash] header fields to add or to replace. A nil value removes a field.
  # @param now [Integer] the time of the signature
  def service_token(test_caller, tenant: nil, sub: nil, claims: {}, header: {}, now: Time.now.to_i)
    payload = {
      'iss' => test_caller.name,
      'aud' => AdminApi::ServiceTokens.own_name,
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

  # Links the current tenant to a tenant of the caller: the link data that
  # Go Vocal writes through Admin HQ.
  def link_tenant_to(test_caller, tenant_host:, tenant: Tenant.current)
    tenant.switch do
      SettingsService.new.activate_feature!(
        'compass', settings: { 'caller' => test_caller.name, 'tenant_host' => tenant_host }
      )
    end
  end
end

RSpec.configure do |config|
  config.include ServiceTokenHelper
end
