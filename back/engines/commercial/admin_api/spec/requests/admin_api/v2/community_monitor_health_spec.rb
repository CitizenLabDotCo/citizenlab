# frozen_string_literal: true

require 'rails_helper'

describe AdminApi::V2::CommunityMonitorHealthController do
  let(:compass) { add_service_caller(name: 'compass:test') }
  let(:compass_host) { 'city.compass.test' }
  let(:tenant) { Tenant.current }
  let(:token) { service_token(compass, tenant: tenant.id, sub: compass_host) }
  let(:path) { "/admin_api/v2/tenants/#{tenant.id}/community_monitor/health" }

  before { link_tenant_to_compass(tenant_host: compass_host) }

  def read_health(path: self.path, token: self.token)
    get path, headers: { 'Authorization' => "Bearer #{token}" }
  end

  it 'has the health of the monitor per quarter, and nothing more' do
    phase = create(:community_monitor_project).phases.first
    question = phase.pmethod.create_default_form!.custom_fields.find_by(key: 'sense_of_safety')
    create(:idea_status_proposed)
    [4, 3].each do |value|
      response = create(:native_survey_response, project: phase.project, creation_phase: phase, created_at: Time.utc(2026, 11, 3, 12))
      create(:custom_field_answer, answerable: response, custom_field: question, value: value)
    end

    read_health

    expect(response).to have_http_status(:ok)
    expect(response.parsed_body).to eq(
      'health' => [{
        'period' => '2026-Q4', 'average' => 3.5,
        'counts' => { '1' => 0, '2' => 0, '3' => 1, '4' => 1, '5' => 0 },
        'categories' => { 'quality_of_life' => 3.5 }
      }]
    )
  end

  it 'is empty while the monitor is off' do
    read_health

    expect(response).to have_http_status(:ok)
    expect(response.parsed_body).to eq('health' => [])
  end

  it 'is empty while the monitor has no answers' do
    create(:community_monitor_project).phases.first.pmethod.create_default_form!

    read_health

    expect(response.parsed_body).to eq('health' => [])
  end

  it 'refuses a tenant id in the path that is not the tenant of the token' do
    read_health(path: "/admin_api/v2/tenants/#{create(:tenant).id}/community_monitor/health")

    expect(response).to have_http_status(:forbidden)
    expect(response.parsed_body).to eq('error' => { 'code' => 'tenant_not_linked' })
  end

  it 'refuses a caller that is not a Compass caller' do
    other = add_service_caller(name: 'otherservice:test', key_id: 'other-1')

    read_health(token: service_token(other, tenant: tenant.id))

    expect(response).to have_http_status(:forbidden)
    expect(response.parsed_body).to eq('error' => { 'code' => 'tenant_not_linked' })
  end

  it 'refuses a call without a token' do
    get path

    expect(response).to have_http_status(:unauthorized)
    expect(response.parsed_body).to eq('error' => { 'code' => 'invalid_token' })
  end

  it 'has no other verb' do
    post path, headers: { 'Authorization' => "Bearer #{token}" }

    expect(response).to have_http_status(:not_found)
  end
end
