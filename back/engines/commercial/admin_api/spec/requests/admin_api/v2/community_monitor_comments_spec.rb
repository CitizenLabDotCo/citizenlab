# frozen_string_literal: true

require 'rails_helper'

describe AdminApi::V2::CommunityMonitorCommentsController do
  let(:compass) { add_service_caller(name: 'compass:test') }
  let(:compass_host) { 'city.compass.test' }
  let(:tenant) { Tenant.current }
  let(:token) { service_token(compass, tenant: tenant.id, sub: compass_host) }
  let(:phase) { create(:community_monitor_project).phases.first }
  let(:question) { phase.pmethod.create_default_form!.custom_fields.find_by(key: 'sense_of_safety') }
  let(:path) { "/admin_api/v2/tenants/#{tenant.id}/community_monitor/questions/#{question.id}/comments" }

  before do
    link_tenant_to_compass(tenant_host: compass_host)
    create(:idea_status_proposed)
    [[2, 'Too dark at night'], [4, 'Fine by day']].each_with_index do |(value, comment), day|
      response = create(:native_survey_response, project: phase.project, creation_phase: phase, created_at: Time.utc(2026, 11, day + 1, 12))
      create(:custom_field_answer, answerable: response, custom_field: question, value: value)
      create(:custom_field_answer, answerable: response, custom_field: question, key: "#{question.key}_follow_up", value: comment)
    end
  end

  def read_comments(path: self.path, token: self.token, **params)
    get path, params: { period: '2026-Q4' }.merge(params), headers: { 'Authorization' => "Bearer #{token}" }
  end

  it 'has a page of comments of the question in the quarter, and nothing more' do
    read_comments

    expect(response).to have_http_status(:ok)
    expect(response.headers['Cache-Control']).to eq 'no-store'
    expect(response.parsed_body).to eq(
      'comments' => [{ 'text' => 'Fine by day', 'value' => 4 }, { 'text' => 'Too dark at night', 'value' => 2 }],
      'total' => 2, 'page' => 1, 'per_page' => 20, 'summary' => nil
    )
  end

  it 'keeps one feeling, and has the summary of the dashboard' do
    analysis = create(:survey_analysis, phase: phase, main_custom_field: question)
    task = create(:summarization_task, analysis: analysis, state: 'succeeded', ended_at: Time.now)
    filters = { published_at_from: '2026-10-01', published_at_to: '2026-12-31', input_follow_up_not_empty: true }
    create(:summary, summary: 'People want more light.', generated_at: Time.utc(2026, 12, 1, 9), background_task: task,
      insight_attributes: { analysis: analysis, filters: filters, inputs_ids: [SecureRandom.uuid] })

    read_comments(feeling: 'negative')

    expect(response.parsed_body).to include(
      'comments' => [{ 'text' => 'Too dark at night', 'value' => 2 }], 'total' => 1,
      'summary' => { 'text' => 'People want more light.', 'generated_at' => '2026-12-01T09:00:00Z', 'comments' => 1 }
    )
  end

  it 'refuses a request without a quarter' do
    get path, headers: { 'Authorization' => "Bearer #{token}" }

    expect(response).to have_http_status(:unprocessable_entity)
    expect(response.parsed_body).to eq('error' => { 'code' => 'invalid' })
  end

  it 'refuses a request that it cannot read' do
    read_comments(period: 'this quarter')

    expect(response).to have_http_status(:unprocessable_entity)
    expect(response.parsed_body).to eq('error' => { 'code' => 'invalid' })
  end

  it 'does not know a question that is not of the monitor' do
    read_comments(path: path.sub(question.id, SecureRandom.uuid))

    expect(response).to have_http_status(:not_found)
    expect(response.parsed_body).to eq('error' => { 'code' => 'not_found' })
  end

  it 'refuses a tenant id in the path that is not the tenant of the token' do
    read_comments(path: path.sub(tenant.id, create(:tenant).id))

    expect(response).to have_http_status(:forbidden)
    expect(response.parsed_body).to eq('error' => { 'code' => 'tenant_not_linked' })
  end

  it 'refuses a caller that is not a Compass caller' do
    other = add_service_caller(name: 'otherservice:test', key_id: 'other-1')

    read_comments(token: service_token(other, tenant: tenant.id))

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
