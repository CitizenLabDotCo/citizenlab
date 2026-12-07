# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'V2 Tenants', admin_api: true do
  explanation <<~TEXT
    The routes below `/admin_api/v2` are for other Go Vocal services. A call has a
    service token in the header `Authorization: Bearer <token>`: a JWT, signed with
    ES256 by a caller that is in the registry of the cluster. The tenant comes from
    the claim `tenant` of the token, and the id in the path must be equal to it.
  TEXT

  header 'Authorization', :authorization

  let(:compass) { add_service_caller(name: 'compass:test') }
  let(:compass_host) { 'city.compass.test' }
  let(:tenant) { Tenant.current }
  let(:id) { tenant.id }
  let(:authorization) { "Bearer #{service_token(compass, tenant: tenant.id, sub: compass_host)}" }

  before { link_tenant_to_compass(tenant_host: compass_host) }

  # @param states [Hash] feature name => active or not
  def switch_features(states)
    config = AppConfiguration.instance
    states.each do |feature, active|
      config.settings[feature] = (config.settings[feature] || {}).merge('allowed' => true, 'enabled' => active)
    end
    config.save!
  end

  get 'admin_api/v2/tenants/:id' do
    response_field :id, 'The id of the tenant', scope: :tenant
    response_field :host, 'The host of the platform', scope: :tenant
    response_field :name, 'The name of the tenant', scope: :tenant
    response_field :locales, 'The locales of the platform', scope: :tenant
    response_field :lifecycle_stage, 'The lifecycle stage of the tenant', scope: :tenant
    response_field :features, 'Each feature of the tenant: true when it is allowed and enabled', scope: :tenant

    # Not in the published API docs: they are public, and this API is for our own services.
    example 'The tenant of the token, in a limited form', document: false do
      switch_features('community_monitor' => true, 'polls' => false)

      do_request

      assert_status 200
      expect(response_headers['Cache-Control']).to eq 'no-store'
      expect(json_response_body.keys).to eq [:tenant]
      expect(json_response_body[:tenant].except(:features)).to eq(
        id: tenant.id,
        host: 'example.org',
        name: tenant.name,
        locales: AppConfiguration.instance.settings('core', 'locales'),
        lifecycle_stage: 'active'
      )
      expect(json_response_body.dig(:tenant, :features))
        .to include(core: true, compass: true, community_monitor: true, polls: false)
    end

    example '[error] The id in the path is not the tenant of the token', document: false do
      do_request(id: create(:tenant).id)

      assert_status 403
      expect(json_response_body).to eq(error: { code: 'tenant_not_linked' })
    end

    example '[error] A tenant that is not linked to the `sub` of the token', document: false do
      SettingsService.new.deactivate_feature!('compass')

      do_request

      assert_status 403
      expect(json_response_body).to eq(error: { code: 'tenant_not_linked' })
    end

    example '[error] No token', document: false do
      header 'Authorization', nil

      do_request

      assert_status 401
      expect(json_response_body).to eq(error: { code: 'invalid_token' })
    end
  end
end
