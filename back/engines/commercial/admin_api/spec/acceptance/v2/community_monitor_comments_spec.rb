# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'V2 Community Monitor comments', admin_api: true do
  header 'Authorization', :authorization

  let(:compass) { add_service_caller(name: 'compass:test') }
  let(:compass_host) { 'city.compass.test' }
  let(:tenant) { Tenant.current }
  let(:tenant_id) { tenant.id }
  let(:authorization) { "Bearer #{service_token(compass, tenant: tenant.id, sub: compass_host)}" }
  let(:phase) { create(:community_monitor_project).phases.first }
  let(:question) { phase.pmethod.create_default_form!.custom_fields.find_by(key: 'place_to_live') }
  let(:question_id) { question.id }
  let(:period) { '2026-Q2' }

  before { link_tenant_to_compass(tenant_host: compass_host) }

  get 'admin_api/v2/tenants/:tenant_id/community_monitor/questions/:question_id/comments' do
    parameter :period, 'The quarter, as 2026-Q2', required: true
    parameter :feeling, 'Only the comments with a negative, neutral or positive answer'
    parameter :page, 'The page, from 1; a page has 20 comments'
    response_field :comments, 'The page: per comment its text and the answer from 1 to 5 that it explains, the newest first'
    response_field :total, 'The number of comments over all pages'
    response_field :summary, 'The summary that the dashboard made of the comments (text, generated_at, comments), or null'

    # `document: false`: the published API docs are public, and this API is for our own services.
    example 'The comments under a question of the Community Monitor', document: false do
      create(:idea_status_proposed)
      answer = create(:native_survey_response, project: phase.project, creation_phase: phase, created_at: Time.utc(2026, 5, 2, 12))
      create(:custom_field_answer, answerable: answer, custom_field: question, value: 4)
      create(:custom_field_answer, answerable: answer, custom_field: question, key: "#{question.key}_follow_up", value: 'A fine place')

      do_request

      assert_status 200
      expect(response_headers['Cache-Control']).to eq 'no-store'
      expect(json_response_body).to eq(comments: [{ text: 'A fine place', value: 4 }], total: 1, page: 1, per_page: 20, summary: nil)
    end

    example '[error] The question is not of the monitor', document: false do
      do_request(question_id: SecureRandom.uuid)

      assert_status 404
      expect(json_response_body).to eq(error: { code: 'not_found' })
    end

    example '[error] The id in the path is not the tenant of the token', document: false do
      do_request(tenant_id: create(:tenant).id)

      assert_status 403
      expect(json_response_body).to eq(error: { code: 'tenant_not_linked' })
    end
  end
end
