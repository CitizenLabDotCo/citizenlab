# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'
require './engines/commercial/public_api/spec/acceptance/v2/support/shared'

resource 'Insights Traffic Sources' do
  explanation <<~EXPLANATION.squish
    Visits and unique visitors per project, time period and traffic source (referrer type).
    A visit counts once for every project it viewed in a period, so the rows of different
    projects don't add up to the platform total. Rows with an empty project_id are visits
    to pages outside a project.
  EXPLANATION

  include_context 'common_auth'

  before do
    AppConfiguration.instance.update!(platform_start_at: '2025-01-01')
  end

  let(:project) { create(:project) }
  let(:other_project) { create(:project) }

  let(:google_session) { create(:session, monthly_user_hash: 'hash_1', referrer: 'https://www.google.com/') }
  let(:direct_session) { create(:session, monthly_user_hash: 'hash_2', referrer: nil) }
  let(:sso_session) { create(:session, monthly_user_hash: 'hash_3', referrer: 'https://accounts.google.com/o/oauth2') }

  before do
    create(:pageview, session: google_session, project_id: project.id, created_at: '2025-01-15')
    create(:pageview, session: google_session, project_id: project.id, created_at: '2025-01-15')
    create(:pageview, session: google_session, project_id: other_project.id, created_at: '2025-01-15')
    create(:pageview, session: direct_session, project_id: project.id, created_at: '2025-01-20')
    create(:pageview, session: sso_session, project_id: project.id, created_at: '2025-02-10')
    create(:pageview, session: direct_session, project_id: nil, created_at: '2025-02-11')
  end

  get '/api/v2/insights/traffic_sources' do
    route_summary 'List traffic sources'
    route_description <<~DESC.squish
      Retrieve visit and visitor counts grouped by project, time period and referrer type.
      Referrer types: direct_entry, search_engine, social_network, sso_redirect, other.
    DESC

    parameter :project_id, 'Only count visits to this project', in: :query, required: false, type: 'string'
    parameter :start_at, 'Start date for the time range (YYYY-MM-DD)', in: :query, required: false, type: 'string'
    parameter :end_at, 'End date for the time range (YYYY-MM-DD)', in: :query, required: false, type: 'string'
    parameter :resolution, 'Time grouping resolution: all, year, month, day. Defaults to month. day needs a project_id.', in: :query, required: false, type: 'string'
    parameter :exclude_admins_and_moderators, 'Leave out the visits of admins and moderators. Visits without a known user are kept. Defaults to false.', in: :query, required: false, type: :boolean
    parameter :page_size, 'The number of rows per page (max 100). Defaults to 25.', in: :query, required: false, type: 'integer'
    parameter :page_number, 'The page to return. Defaults to 1.', in: :query, required: false, type: 'integer'

    example_request 'Returns traffic sources per project, grouped by month (default)' do
      assert_status 200
      expect(json_response_body[:traffic_sources]).to contain_exactly(
        { project_id: project.id, date_group: '2025-01-01', referrer_type: 'direct_entry', visits: 1, visitors: 1 },
        { project_id: project.id, date_group: '2025-01-01', referrer_type: 'search_engine', visits: 1, visitors: 1 },
        { project_id: other_project.id, date_group: '2025-01-01', referrer_type: 'search_engine', visits: 1, visitors: 1 },
        { project_id: project.id, date_group: '2025-02-01', referrer_type: 'sso_redirect', visits: 1, visitors: 1 },
        { project_id: nil, date_group: '2025-02-01', referrer_type: 'direct_entry', visits: 1, visitors: 1 }
      )
      expect(json_response_body[:meta]).to eq({ current_page: 1, total_pages: 1 })
    end

    example 'Returns the documented row fields', document: false do
      do_request
      expect(json_response_body[:traffic_sources].first.keys.map(&:to_s))
        .to match_array(PublicApi::V2::Insights::TrafficSourcesController::COLUMNS)
    end

    context 'with project_id filter' do
      let(:project_id) { other_project.id }

      example_request 'Returns traffic sources for a specific project' do
        assert_status 200
        expect(json_response_body[:traffic_sources]).to eq [
          { project_id: other_project.id, date_group: '2025-01-01', referrer_type: 'search_engine', visits: 1, visitors: 1 }
        ]
      end
    end

    context 'with resolution=all' do
      let(:resolution) { 'all' }
      let(:project_id) { project.id }

      example_request 'Returns one row per referrer type, without a period', document: false do
        assert_status 200
        expect(json_response_body[:traffic_sources]).to contain_exactly(
          { project_id: project.id, date_group: nil, referrer_type: 'direct_entry', visits: 1, visitors: 1 },
          { project_id: project.id, date_group: nil, referrer_type: 'search_engine', visits: 1, visitors: 1 },
          { project_id: project.id, date_group: nil, referrer_type: 'sso_redirect', visits: 1, visitors: 1 }
        )
      end
    end

    context 'with visits of admins and moderators' do
      let(:resolution) { 'all' }
      let(:project_id) { other_project.id }

      before do
        admin_and_moderator_highest_roles.each do |role|
          session = create(:session, monthly_user_hash: "#{role}_hash", highest_role: role, referrer: 'https://www.google.com/')
          create(:pageview, session: session, project_id: other_project.id, created_at: '2025-01-16')
        end
      end

      example_request 'Includes visits of admins and moderators by default', document: false do
        assert_status 200
        expect(json_response_body[:traffic_sources].first[:visits]).to eq(1 + admin_and_moderator_highest_roles.size)
      end

      context 'with exclude_admins_and_moderators=true' do
        let(:exclude_admins_and_moderators) { true }

        example_request 'Returns traffic sources excluding admins and moderators', document: false do
          assert_status 200
          expect(json_response_body[:traffic_sources].first[:visits]).to eq(1)
        end
      end
    end

    context 'when the page size is smaller than the number of rows' do
      let(:page_size) { 2 }

      example_request 'Returns the first page of rows', document: false do
        assert_status 200
        expect(json_response_body[:traffic_sources].size).to eq(2)
        expect(json_response_body[:meta]).to eq({ current_page: 1, total_pages: 3 })
      end
    end

    context 'with resolution=day and a project_id' do
      let(:resolution) { 'day' }
      let(:project_id) { project.id }
      let(:start_at) { '2025-01-01' }

      example_request 'Returns traffic sources for a project, grouped by day', document: false do
        assert_status 200
        expect(json_response_body[:traffic_sources]).to contain_exactly(
          { project_id: project.id, date_group: '2025-01-15', referrer_type: 'search_engine', visits: 1, visitors: 1 },
          { project_id: project.id, date_group: '2025-01-20', referrer_type: 'direct_entry', visits: 1, visitors: 1 },
          { project_id: project.id, date_group: '2025-02-10', referrer_type: 'sso_redirect', visits: 1, visitors: 1 }
        )
      end
    end

    context 'with resolution=day and no project_id' do
      let(:resolution) { 'day' }

      example_request 'Returns 400 error', document: false do
        assert_status 400
        expect(json_response_body[:parameter_name]).to eq('resolution')
        expect(json_response_body[:allowed_values]).to eq(%w[all year month])
      end
    end

    context 'with an invalid resolution' do
      let(:resolution) { 'hour' }
      let(:project_id) { project.id }

      example_request 'Returns 400 error', document: false do
        assert_status 400
        expect(json_response_body[:parameter_name]).to eq('resolution')
        expect(json_response_body[:allowed_values]).to eq(%w[all year month day])
      end
    end
  end
end
