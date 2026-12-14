# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'V2 Community Monitor survey', admin_api: true do
  header 'Authorization', :authorization

  let(:compass) { add_service_caller(name: 'compass:test') }
  let(:compass_host) { 'city.compass.test' }
  let(:tenant) { Tenant.current }
  let(:tenant_id) { tenant.id }
  let(:authorization) { "Bearer #{service_token(compass, tenant: tenant.id, sub: compass_host)}" }

  before { link_tenant_to_compass(tenant_host: compass_host) }

  get 'admin_api/v2/tenants/:tenant_id/community_monitor/survey' do
    response_field :fields_last_updated_at, 'The time of the last change of the survey', scope: :survey
    response_field :questions, 'The sentiment questions, in the order of the survey', scope: :survey

    # `document: false`: the published API docs are public, and this API is for our own services.
    example 'The sentiment questions of the Community Monitor survey', document: false do
      create(:community_monitor_project).phases.first.pmethod.create_default_form!

      do_request

      assert_status 200
      expect(response_headers['Cache-Control']).to eq 'no-store'
      expect(json_response_body[:survey].keys).to eq %i[fields_last_updated_at questions]
      expect(json_response_body.dig(:survey, :questions).size).to eq 11
      expect(json_response_body.dig(:survey, :questions, 0)).to include(key: 'place_to_live', standard: true, enabled: true)
    end

    example 'No survey: the monitor is off', document: false do
      do_request

      assert_status 200
      expect(json_response_body).to eq(survey: nil)
    end

    example '[error] The id in the path is not the tenant of the token', document: false do
      do_request(tenant_id: create(:tenant).id)

      assert_status 403
      expect(json_response_body).to eq(error: { code: 'tenant_not_linked' })
    end
  end
end
