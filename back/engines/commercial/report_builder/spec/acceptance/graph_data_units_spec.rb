# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Graph data units' do
  explanation <<~DESC
    Data units for graphs in reports, and the live figures that themed widgets show to
    any visitor.
  DESC

  header 'Content-Type', 'application/json'

  let(:project) { create(:project) }

  before do
    @gender = 'female'

    @custom_field = create(:custom_field_select, key: :gender, resource_type: 'User', options: [create(:custom_field_option, key: 'female')])

    filtered_date = Date.new(2022, 9, 1)
    craftjs_json = {
      'ROOT' => { 'type' => 'div', 'nodes' => ['gJxirq8X7m'], 'props' => { 'id' => 'e2e-content-builder-frame' }, 'custom' => {}, 'hidden' => false, 'isCanvas' => true, 'displayName' => 'div', 'linkedNodes' => {} },
      'gJxirq8X7m' => {
        'type' => { 'resolvedName' => 'DemographicsWidget' },
        'nodes' => [],
        'props' => {
          'endAt' => (filtered_date + 1.year).to_time.iso8601,
          'title' => 'Demographics',
          'startAt' => (filtered_date - 1.year).to_time.iso8601,
          'customFieldId' => @custom_field.id
        },
        'hidden' => false,
        'parent' => 'ROOT',
        'isCanvas' => false,
        'displayName' => 'DemographicsWidget',
        'linkedNodes' => {}
      }
    }
    phase = create(:phase,
      start_at: 2.days.ago,
      end_at: 2.days.from_now,
      project: project)

    @report = create(
      :report,
      :visible,
      layout: build(:layout, craftjs_json: craftjs_json),
      phase: phase
    )

    # Make TimeBoundariesParser work as expected
    AppConfiguration.instance.update!(
      created_at: filtered_date - 2.days,
      platform_start_at: filtered_date - 2.days
    )

    # This is used if the data query is implemented with Analytics API
    # create(:dimension_date, date: filtered_date)
    # create(:dimension_type, name: 'idea', parent: 'post')

    # With the current implementation, registration_completed_at is used to filter users by startAt/endAt.
    # But the participation date can be used instead in the future (Idea#created_at).
    participant = create(:user, custom_field_answers: [build(:custom_field_answer, custom_field: @custom_field, value: @gender)], registration_completed_at: filtered_date)
    create(:idea, project: project, created_at: filtered_date, author: participant)
    _not_returned_idea = create(:idea, project: create(:project), created_at: filtered_date, author: create(:user, custom_field_answers: [build(:custom_field_answer, custom_field: @custom_field, value: @gender)]))
  end

  def expected_series
    { :_blank => 0, @gender => 1 }.symbolize_keys
  end

  get '/web_api/v1/reports/graph_data_units/live' do
    parameter :resolved_name, 'Name of graph component on FE'
    parameter :props, 'Props of graph component on FE that are stored in Craftjs JSON and used to query data'

    describe 'when user authorized' do
      before { admin_header_token }

      let(:resolved_name) { 'DemographicsWidget' }
      let(:props) { { project_id: project.id, custom_field_id: @custom_field.id } }

      example_request 'Get live data for graph only for relevant project' do
        assert_status 200
        expect(json_response_body.dig(:data, :attributes, :series)).to eq(expected_series)
      end
    end

    describe 'when a moderator mixes prop key spellings' do
      let(:other_project) { create(:single_phase_ideation_project) }
      let(:other_phase) { other_project.phases.first }

      let(:resolved_name) { 'MostReactedIdeasWidget' }
      let(:props) { { project_id: project.id, phaseId: other_phase.id } }

      before do
        create(:idea, project: other_project, phases: [other_phase])
        header_token_for create(:project_moderator, projects: [project])
      end

      example 'returns 401 (Unauthorized)', document: false do
        do_request
        assert_status 401
      end
    end

    describe 'when a moderator sends both spellings of the same id' do
      let(:other_project) { create(:project) }

      let(:resolved_name) { 'VisitorsWidget' }
      let(:props) { { project_id: project.id, projectId: other_project.id } }

      before { header_token_for create(:project_moderator, projects: [project]) }

      example 'returns 401 (Unauthorized)', document: false do
        do_request
        assert_status 401
      end
    end

    describe 'when a moderator adds a foreign id the widget does not read' do
      let(:other_project) { create(:project) }
      let(:own_phase) { create(:phase, project: project) }

      let(:resolved_name) { 'VisitorsWidget' }
      let(:props) { { phase_id: own_phase.id, project_id: other_project.id } }

      before { header_token_for create(:project_moderator, projects: [project]) }

      example 'returns 401 (Unauthorized)', document: false do
        do_request
        assert_status 401
      end
    end

    describe 'when a moderator sends a list of ids' do
      let(:other_project) { create(:project) }

      let(:resolved_name) { 'VisitorsWidget' }
      let(:props) { { project_id: [project.id, other_project.id] } }

      before { header_token_for create(:project_moderator, projects: [project]) }

      example 'returns 401 (Unauthorized)', document: false do
        do_request
        assert_status 401
      end
    end

    include_examples 'not authorized to visitors'
    include_examples 'not authorized to normal users'
  end

  get '/web_api/v1/reports/graph_data_units/published' do
    parameter :report_id, 'Report ID', required: true
    parameter :graph_id, 'Graph ID provided by Craftjs', required: true

    # parameters
    let(:report_id) { @report.id }
    let(:graph_id) { 'gJxirq8X7m' }

    # used for test setup
    let(:user) { create(:admin) }

    before do
      ReportBuilder::ReportPublisher.new(@report, user).publish
    end

    context 'when user has access to phase' do
      before do
        group = create(:group)
        create(:membership, user: user, group: group)
        project.update!(visible_to: 'groups', groups: [group])
        header_token_for user
      end

      example_request 'Get published data for graph' do
        assert_status 200
        expect(json_response_body.dig(:data, :attributes, :series)).to eq(expected_series)
      end
    end

    context "when user doesn't have access to phase" do
      before do
        user = create(:user)
        project.update!(visible_to: 'groups', groups: [])
        header_token_for user
      end

      example_request 'returns 401 (Unauthorized)' do
        assert_status 401
      end
    end

    context 'when user is not logged in' do
      example_request 'Get published data for graph' do
        assert_status 200
        expect(json_response_body.dig(:data, :attributes, :series)).to eq(expected_series)
      end
    end
  end

  # The platform cache key is the same in every example, so each one starts from an empty
  # cache.
  get '/web_api/v1/reports/graph_data_units/public' do
    parameter :resolved_name, 'Name of a query any visitor may read. Only "LiveFiguresWidget" for now.', required: true
    parameter :props, <<~DESC, required: true
      scope_type: what to count, only "platform" for now. include_unlisted: with "true",
      also count projects that open by link but are in no public list.
    DESC

    let(:resolved_name) { 'LiveFiguresWidget' }
    let(:props) { { scope_type: 'platform' } }

    before do
      Rails.cache.clear
      SettingsService.new.activate_feature!('themed_widgets')
      # The setup above gives the platform one listed project with one idea.
      create(:idea, project: create(:project, listed: false))
    end

    after { Rails.cache.clear }

    example_request 'Get the live figures of the platform' do
      assert_status 200
      expect(response_data[:type]).to eq 'report_builder_data_units'
      expect(response_data[:attributes].keys).to match_array(ReportBuilder::Queries::LiveFigures::FIGURES.keys)
      expect(response_data[:attributes][:ideas]).to eq 2
    end

    example 'Get the live figures including link-only projects' do
      do_request(props: { scope_type: 'platform', include_unlisted: 'true' })

      assert_status 200
      expect(response_data[:attributes][:ideas]).to eq 3
    end

    example 'Keep the two totals apart in the cache', document: false do
      do_request
      do_request(props: { scope_type: 'platform', include_unlisted: 'true' })

      expect(response_data[:attributes][:ideas]).to eq 3
    end

    example 'Ignore a preview link, as every visitor gets the same answer', document: false do
      settings = AppConfiguration.instance.settings
      settings['project_preview_link'] = { 'enabled' => true, 'allowed' => true }
      AppConfiguration.instance.update!(settings: settings)
      draft = create(:project, :draft)
      create(:idea, project: draft)
      header('Cookie', "preview_token=#{draft.preview_token}")

      do_request

      assert_status 200
      expect(response_data[:attributes][:ideas]).to eq 2
    end

    example 'Ignore project props, as the scope decides what is counted', document: false do
      do_request(props: { scope_type: 'platform', project_id: create(:project).id })

      assert_status 200
      expect(response_data[:attributes][:ideas]).to eq 2
    end

    example '[error] Get the figures of an unknown scope', document: false do
      do_request(props: { scope_type: 'galaxy' })

      assert_status 422
      expect(json_response_body.dig(:errors, :scope_type, 0, :error)).to eq 'inclusion'
    end

    example '[error] Send props that are not a hash', document: false do
      do_request(props: 'x')

      assert_status 422
    end

    example '[error] Get the figures with themed widgets off', document: false do
      SettingsService.new.deactivate_feature!('themed_widgets')

      do_request

      assert_status 401
      expect(json_response_body.dig(:errors, :base, 0, :error)).to eq 'themed_widgets_disabled'
    end

    example '[error] Get a query that is not public, or no query', document: false do
      names = ReportBuilder::QueryRepository::GRAPH_RESOLVED_NAMES_CLASSES.keys -
              ReportBuilder::QueryRepository::PUBLIC_RESOLVED_NAMES
      users = [nil, create(:user), create(:admin)]

      (names + ['UnknownWidget', nil]).product(users).each do |name, user|
        user ? header_token_for(user) : header('Authorization', nil)
        do_request(resolved_name: name, props: { scope_type: 'platform', project_id: project.id })

        expect(status).to eq(401), "#{name.inspect} answered #{status} for #{user&.highest_role || 'a visitor'}"
      end
    end
  end
end
