# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'V2 Areas', admin_api: true do
  header 'Authorization', :authorization

  let(:compass) { add_service_caller(name: 'compass:test') }
  let(:compass_host) { 'city.compass.test' }
  let(:tenant) { Tenant.current }
  let(:tenant_id) { tenant.id }
  let(:authorization) { "Bearer #{service_token(compass, tenant: tenant.id, sub: compass_host)}" }

  before { link_tenant_to_compass(tenant_host: compass_host) }

  get 'admin_api/v2/tenants/:tenant_id/areas' do
    response_field :areas, 'Per area: its id, titles and place in the order'

    # `document: false`: the published API docs are public, and this API is for our own services.
    example 'The areas of the platform', document: false do
      area = create(:area)

      do_request

      assert_status 200
      expect(json_response_body).to eq(areas: [{ id: area.id, title_multiloc: area.title_multiloc.symbolize_keys, ordering: area.ordering }])
    end

    example '[error] The id in the path is not the tenant of the token', document: false do
      do_request(tenant_id: create(:tenant).id)

      assert_status 403
      expect(json_response_body).to eq(error: { code: 'tenant_not_linked' })
    end
  end
end
