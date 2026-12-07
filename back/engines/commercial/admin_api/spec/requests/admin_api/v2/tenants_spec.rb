# frozen_string_literal: true

require 'rails_helper'

# The answer of `GET /admin_api/v2/tenants/:id` is a limited tenant. The
# settings of a tenant hold secrets of the customer (client secrets of sign-in
# methods, API keys), so no value of a setting can be in the answer.
describe AdminApi::V2::TenantsController do
  let(:compass) { add_service_caller(name: 'compass:test') }
  let(:compass_host) { 'city.compass.test' }
  let(:tenant) { Tenant.current }
  let(:config) { AppConfiguration.instance }

  before { link_tenant_to_compass(tenant_host: compass_host) }

  def read_tenant
    token = service_token(compass, tenant: tenant.id, sub: compass_host)
    get "/admin_api/v2/tenants/#{tenant.id}", headers: { 'Authorization' => "Bearer #{token}" }
    expect(response).to have_http_status(:ok)
    response.parsed_body
  end

  # Each value of a JSON structure that is not an object or a list.
  def leaves(value)
    case value
    when Hash then value.values.flat_map { |item| leaves(item) }
    when Array then value.flat_map { |item| leaves(item) }
    else [value]
    end
  end

  describe 'the form of the answer' do
    it 'has the tenant with the fixed attributes, and nothing more' do
      body = read_tenant

      expect(body.keys).to eq %w[tenant]
      expect(body['tenant'].keys).to eq %w[id host name locales lifecycle_stage features]
      expect(body['tenant'].except('features')).to eq(
        'id' => tenant.id,
        'host' => tenant.host,
        'name' => tenant.name,
        'locales' => config.settings('core', 'locales'),
        'lifecycle_stage' => config.settings('core', 'lifecycle_stage')
      )
    end

    it 'has each feature of the settings, with only true or false' do
      features = read_tenant.dig('tenant', 'features')

      expect(features.keys).to match_array(config.settings.keys)
      expect(features.keys).to include('core', 'compass', 'polls')
      expect(features.values).to all(be(true).or(be(false)))
    end

    it 'says true only for a feature that is allowed and enabled' do
      states = {
        'polls' => { 'allowed' => true, 'enabled' => true },
        'surveys' => { 'allowed' => true, 'enabled' => false },
        'volunteering' => { 'allowed' => false, 'enabled' => true },
        'widgets' => { 'allowed' => false, 'enabled' => false }
      }
      config.update_column(:settings, config.settings.merge(states))

      expect(read_tenant.dig('tenant', 'features'))
        .to include('polls' => true, 'surveys' => false, 'volunteering' => false, 'widgets' => false)
    end

    it 'is not the tenant of the routes with no version' do
      get "/admin_api/tenants/#{tenant.id}", headers: { 'Authorization' => ENV.fetch('ADMIN_API_TOKEN') }
      old_keys = response.parsed_body.keys

      expect(old_keys).to include('settings')
      expect(read_tenant['tenant'].keys & (old_keys - %w[id host name])).to be_empty
    end
  end

  describe 'the values of the settings' do
    let(:secret) { 'secret-9d2c41f7-must-not-leave' }

    it 'gives no secret of a feature of the schema' do
      config.settings['core']['weglot_api_key'] = secret
      config.settings['esri_integration'] = { 'allowed' => true, 'enabled' => true, 'api_key' => secret }
      config.save!

      body = read_tenant

      expect(response.body).not_to include(secret)
      expect(body.dig('tenant', 'features')).to include('core' => true, 'esri_integration' => true)
    end

    # The settings are written with no validation here: the answer must be safe
    # for each content of the column, also for one that the schema refuses.
    it 'gives no value of a setting, for each feature and each form of the settings' do
      settings = config.settings.transform_values do |feature|
        feature.merge('client_secret' => secret, 'nested' => { 'api_key' => secret, 'list' => [secret, { 'key' => secret }] })
      end
      settings['core'] = settings['core'].merge('organization_name' => { 'en' => secret })
      settings['odd_values'] = { 'allowed' => secret, 'enabled' => secret }
      settings['odd_objects'] = { 'allowed' => { 'key' => secret }, 'enabled' => [secret] }
      settings['half_feature'] = { 'enabled' => true, 'value' => secret }
      settings['no_feature'] = secret
      settings['list'] = [secret, { 'allowed' => true, 'enabled' => true }]
      config.update_column(:settings, settings)

      body = read_tenant
      features = body.dig('tenant', 'features')

      expect(response.body).not_to include(secret)
      expect(features.values).to all(be(true).or(be(false)))
      expect(features).to include('odd_values' => false, 'odd_objects' => false)
      expect(features.keys).not_to include('half_feature', 'no_feature', 'list')
      # Only these attributes of the answer are not true or false.
      expect(leaves(body['tenant'].except('id', 'host', 'name', 'locales', 'lifecycle_stage')))
        .to all(be(true).or(be(false)))
    end

    it 'gives no value of the link itself' do
      read_tenant

      expect(response.body).not_to include(compass_host)
    end
  end
end
