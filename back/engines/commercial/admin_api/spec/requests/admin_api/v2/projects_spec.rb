# frozen_string_literal: true

require 'rails_helper'

describe AdminApi::V2::ProjectsController do
  let(:compass) { add_service_caller(name: 'compass:test') }
  let(:compass_host) { 'city.compass.test' }
  let(:tenant) { Tenant.current }
  let(:path) { "/admin_api/v2/tenants/#{tenant.id}/projects" }

  before { link_tenant_to_compass(tenant_host: compass_host) }

  it 'answers a Compass caller' do
    get path, headers: { 'Authorization' => "Bearer #{service_token(compass, tenant: tenant.id, sub: compass_host)}" }

    expect(response).to have_http_status(:ok)
  end

  it 'refuses a caller that is not a Compass caller' do
    other = add_service_caller(name: 'otherservice:test', key_id: 'other-1')

    get path, headers: { 'Authorization' => "Bearer #{service_token(other, tenant: tenant.id)}" }

    expect(response).to have_http_status(:forbidden)
    expect(response.parsed_body).to eq('error' => { 'code' => 'tenant_not_linked' })
  end

  it 'refuses a call without a token' do
    get path

    expect(response).to have_http_status(:unauthorized)
  end
end
