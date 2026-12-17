# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'V2 Projects', admin_api: true do
  header 'Authorization', :authorization

  let(:compass) { add_service_caller(name: 'compass:test') }
  let(:compass_host) { 'city.compass.test' }
  let(:tenant) { Tenant.current }
  let(:tenant_id) { tenant.id }
  let(:authorization) { "Bearer #{service_token(compass, tenant: tenant.id, sub: compass_host)}" }

  before { link_tenant_to_compass(tenant_host: compass_host) }

  get 'admin_api/v2/tenants/:tenant_id/projects' do
    parameter :ids, 'Only these projects (at most 100); an id that is missing is a project that is gone'
    parameter :page, 'The page, from 1; a page has 100 projects'
    response_field :projects, 'Per project: its titles, state, link, areas, phases and events'
    response_field :total, 'The number of projects over all pages'

    # `document: false`: the published API docs are public, and this API is for our own services.
    example 'The projects of the platform', document: false do
      project = create(:project_with_phases)

      do_request

      assert_status 200
      expect(response_headers['Cache-Control']).to eq 'no-store'
      expect(json_response_body).to include(total: 1, page: 1, per_page: 100)
      expect(json_response_body[:projects]).to match [include(id: project.id, phases: all(include(:participation_method, :placement_type)))]
    end

    example '[error] A page that it cannot read', document: false do
      do_request(page: 'two')

      assert_status 422
      expect(json_response_body).to eq(error: { code: 'invalid' })
    end

    example '[error] The id in the path is not the tenant of the token', document: false do
      do_request(tenant_id: create(:tenant).id)

      assert_status 403
      expect(json_response_body).to eq(error: { code: 'tenant_not_linked' })
    end
  end
end
