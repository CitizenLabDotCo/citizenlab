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

  post 'admin_api/v2/tenants/:tenant_id/projects' do
    header 'Content-Type', 'application/json'
    with_options scope: :project do
      parameter :title_multiloc, 'The title', required: true
      parameter :description_multiloc, 'A short description, plain text'
      parameter :area_ids, 'The areas'
      parameter :phases, 'Per phase: title_multiloc, participation_method, placement_type, start_at, end_at (days)', required: true
      parameter :events, 'Per event: title_multiloc, date (a day)'
    end
    response_field :project, 'The new project, as the list of projects gives it'
    response_field :pusher, '`moderator` or `invited`: what the person in `act` got'

    let(:authorization) { "Bearer #{service_token(compass, tenant: tenant.id, sub: compass_host, claims: { act: { type: 'user', email: 'ann@example.com', name: 'Ann' } })}" }
    let(:title_multiloc) { { en: 'The new square' } }
    let(:phases) { [{ title_multiloc: { en: 'Your ideas' }, participation_method: 'ideation', start_at: '2027-03-01', end_at: '2027-04-30' }] }

    example 'Push a participation plan as a draft project', document: false do
      do_request

      assert_status 201
      expect(json_response_body).to include(pusher: 'invited', project: include(publication_status: 'draft', phases: [include(participation_method: 'ideation')]))
    end

    example '[error] A plan without phases', document: false do
      do_request(project: { title_multiloc: { en: 'The new square' }, phases: [] })

      assert_status 422
      expect(json_response_body).to eq(error: { code: 'invalid', details: { phases: [{ error: 'blank' }] } })
    end
  end
end
