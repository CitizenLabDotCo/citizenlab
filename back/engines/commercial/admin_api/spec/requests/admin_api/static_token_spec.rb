# frozen_string_literal: true

require 'rails_helper'

# The routes of the admin API with no version keep their static token.
describe AdminApi::AdminApiController do
  let(:static_token) { ENV.fetch('ADMIN_API_TOKEN') }

  def get_tenants(headers = {})
    get '/admin_api/tenants', headers: headers
  end

  it 'accepts the token' do
    get_tenants('Authorization' => static_token)

    expect(response).to have_http_status(:ok)
    expect(response.parsed_body.pluck('host')).to include('example.org')
  end

  it 'still selects the tenant with a parameter or a header' do
    tenant = Tenant.current

    get '/admin_api/areas', params: { tenant_id: tenant.id }, headers: { 'Authorization' => static_token }
    expect(response).to have_http_status(:ok)

    get '/admin_api/areas', headers: { 'Authorization' => static_token, 'tenant' => tenant.id }
    expect(response).to have_http_status(:ok)
  end

  it 'refuses a call with no header' do
    get_tenants

    expect(response).to have_http_status(:unauthorized)
    expect(response.parsed_body).to eq('error' => 'Not Authorized')
  end

  it 'refuses another token, a part of the token and a longer token' do
    ['wrong', static_token[0..-2], "#{static_token}x", "Bearer #{static_token}", static_token.upcase].each do |value|
      get_tenants('Authorization' => value)

      expect(response).to have_http_status(:unauthorized)
    end
  end

  it 'refuses an empty header, also when the variable is empty' do
    stub_env('ADMIN_API_TOKEN', '')

    get_tenants('Authorization' => '')
    expect(response).to have_http_status(:unauthorized)

    get_tenants
    expect(response).to have_http_status(:unauthorized)
  end

  it 'refuses a service token' do
    compass = add_service_caller(name: 'compass:test')
    link_tenant_to(compass, tenant_host: 'city.compass.test')

    get_tenants('Authorization' => "Bearer #{service_token(compass, tenant: Tenant.current.id, sub: 'city.compass.test')}")

    expect(response).to have_http_status(:unauthorized)
  end
end
