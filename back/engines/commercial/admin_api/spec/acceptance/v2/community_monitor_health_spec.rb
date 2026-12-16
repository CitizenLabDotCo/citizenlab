# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'V2 Community Monitor health', admin_api: true do
  header 'Authorization', :authorization

  let(:compass) { add_service_caller(name: 'compass:test') }
  let(:compass_host) { 'city.compass.test' }
  let(:tenant) { Tenant.current }
  let(:tenant_id) { tenant.id }
  let(:authorization) { "Bearer #{service_token(compass, tenant: tenant.id, sub: compass_host)}" }

  before { link_tenant_to_compass(tenant_host: compass_host) }

  get 'admin_api/v2/tenants/:tenant_id/community_monitor/health' do
    response_field :health, 'Per quarter: the average over all answers, the answers per value, and the average per category'

    # `document: false`: the published API docs are public, and this API is for our own services.
    example 'The health of the Community Monitor', document: false do
      phase = create(:community_monitor_project).phases.first
      question = phase.pmethod.create_default_form!.custom_fields.find_by(key: 'place_to_live')
      create(:idea_status_proposed)
      answer = create(:native_survey_response, project: phase.project, creation_phase: phase, created_at: Time.utc(2026, 5, 2, 12))
      create(:custom_field_answer, answerable: answer, custom_field: question, value: 4)

      do_request

      assert_status 200
      expect(response_headers['Cache-Control']).to eq 'no-store'
      expect(json_response_body).to eq(
        health: [{ period: '2026-Q2', average: 4.0, counts: { '1': 0, '2': 0, '3': 0, '4': 1, '5': 0 }, categories: { quality_of_life: 4.0 } }]
      )
    end

    example 'No health: the monitor is off', document: false do
      do_request

      assert_status 200
      expect(json_response_body).to eq(health: [])
    end

    example '[error] The id in the path is not the tenant of the token', document: false do
      do_request(tenant_id: create(:tenant).id)

      assert_status 403
      expect(json_response_body).to eq(error: { code: 'tenant_not_linked' })
    end
  end
end
