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

  describe 'a push' do
    let(:project) do
      { title_multiloc: { 'en' => 'The new square' }, description_multiloc: { 'en' => 'Trees and benches.' },
        phases: [{ title_multiloc: { 'en' => 'Your ideas' }, participation_method: 'ideation', start_at: '2027-03-01', end_at: '2027-04-30' }] }
    end

    def push(body, act: { 'type' => 'user', 'email' => 'ann@example.com', 'name' => 'Ann' }, caller: compass)
      token = service_token(caller, tenant: tenant.id, sub: compass_host, claims: { act: act }.compact)
      post path, params: body.to_json, headers: { 'Authorization' => "Bearer #{token}", 'Content-Type' => 'application/json' }
    end

    it 'makes the draft project and answers it as the read does, with what the person who pushed got' do
      push({ project: project })

      expect(response).to have_http_status(:created)
      expect(response.parsed_body).to include(
        'pusher' => 'invited',
        'project' => include('title_multiloc' => { 'en' => 'The new square' }, 'publication_status' => 'draft',
          'phases' => [include('participation_method' => 'ideation', 'start_at' => '2027-03-01', 'end_at' => '2027-04-30')])
      )
    end

    it 'refuses a push that a system makes, and a plan that is not valid' do
      push({ project: project }, act: { 'type' => 'system', 'name' => 'Compass' })
      expect(response).to have_http_status(:unprocessable_entity)
      expect(response.parsed_body).to eq('error' => { 'code' => 'no_person' })

      push({ project: project.merge(phases: []) })
      expect(response.parsed_body).to eq('error' => { 'code' => 'invalid', 'details' => { 'phases' => [{ 'error' => 'blank' }] } })
      expect(Project.count).to eq 0
    end

    it 'refuses a caller that is not a Compass caller' do
      push({ project: project }, caller: add_service_caller(name: 'otherservice:test', key_id: 'other-1'))

      expect(response).to have_http_status(:forbidden)
      expect(Project.count).to eq 0
    end
  end
end
