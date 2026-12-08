# frozen_string_literal: true

require 'rails_helper'

# Compares each named dashboard query with the same query sent to the analytics
# endpoint. The two return the same data for as long as both exist.
describe ReportBuilder::WebApi::V1::GraphDataUnitsController do
  let(:headers) { { 'Cookie' => auth_cookie(create(:admin)) } }

  # The front end sends lists in the bracket format ("query[][fact]=...").
  def analytics_attributes(query)
    get "/web_api/v1/analytics?#{Rack::Utils.build_nested_query(query: query)}", headers: headers
    expect(response).to have_http_status(:ok)
    response.parsed_body.dig('data', 'attributes')
  end

  def named_query_attributes(resolved_name, props = {})
    params = Rack::Utils.build_nested_query({ resolved_name: resolved_name, props: props }.compact_blank)
    get "/web_api/v1/reports/graph_data_units/live?#{params}", headers: headers
    expect(response).to have_http_status(:ok)
    response.parsed_body.dig('data', 'attributes')
  end

  shared_examples 'the same result with and without admins and moderators' do
    it 'matches the analytics endpoint' do
      expect(named).to eq(analytics)
    end

    it 'matches the analytics endpoint when admins and moderators are excluded' do
      enable_exclude_admins_and_moderators_from_statistics

      expect(named).to eq(analytics)
    end
  end

  describe 'FirstSessionDateWidget' do
    let(:analytics) do
      analytics_attributes({ fact: 'session', aggregations: { all: 'count', 'dimension_date_created.date': 'min' } })
    end
    let(:named) { named_query_attributes('FirstSessionDateWidget') }

    before do
      dates = [Date.new(2022, 9, 1), Date.new(2022, 10, 1)]
      dates.each { |date| create(:dimension_date, date: date) }
      create(:session, created_at: dates.last.to_time(:utc))
      create(:session, created_at: dates.first.to_time(:utc), user_id: create(:admin).id)
    end

    include_examples 'the same result with and without admins and moderators'

    it 'returns the first session date' do
      expect(named).to eq([{ 'count' => 2, 'min_dimension_date_created_date' => '2022-09-01' }])
    end
  end

  describe 'ProjectStatusWidget' do
    let_it_be(:finished_project) { create(:phase, start_at: '2022-01-01', end_at: '2022-01-31').project }

    before_all do
      # The day a phase ends depends on the time zone, so cover the days around it.
      (Date.new(2022, 1, 30)..Date.new(2022, 2, 1)).each { |date| create(:dimension_date, date: date) }
      create(:dimension_date, date: Time.now.utc.to_date)

      create(:single_phase_ideation_project, admin_publication_attributes: { publication_status: 'archived' })
      create(
        :single_phase_ideation_project,
        admin_publication_attributes: { publication_status: 'draft' },
        phase_attrs: { start_at: '2022-01-01', end_at: '2022-01-31' }
      )
      create(:single_phase_ideation_project)
    end

    def front_end_query(start_at: nil, end_at: nil, project_id: nil)
      shared_filters = {
        'dimension_date.date': { from: start_at, to: end_at }.compact.presence,
        'dimension_project.id': project_id
      }.compact

      total, active, archived, finished, draft = [
        {},
        { status: 'published' },
        { status: 'archived' },
        { finished: true },
        { status: 'draft', finished: false }
      ].map do |filters|
        { fact: 'project_status', aggregations: { all: 'count' }, filters: filters.merge(shared_filters).presence }.compact
      end

      start_at && end_at ? [archived, finished] : [total, active, archived, finished, draft]
    end

    [
      {},
      { start_at: '2022-01-01', end_at: '2022-12-31' },
      { start_at: '2022-01-01' },
      { end_at: '2022-12-31' }
    ].each do |dates|
      context "with #{dates.presence || 'no dates'}" do
        let(:analytics) { analytics_attributes(front_end_query(**dates)) }
        let(:named) { named_query_attributes('ProjectStatusWidget', dates) }

        include_examples 'the same result with and without admins and moderators'
      end

      context "with a project and #{dates.presence || 'no dates'}" do
        let(:analytics) { analytics_attributes(front_end_query(**dates, project_id: finished_project.id)) }
        let(:named) { named_query_attributes('ProjectStatusWidget', dates.merge(project_id: finished_project.id)) }

        include_examples 'the same result with and without admins and moderators'
      end
    end

    it 'counts the finished project within a date range' do
      props = { start_at: '2022-01-01', end_at: '2022-12-31' }

      expect(named_query_attributes('ProjectStatusWidget', props)).to eq([[{ 'count' => 0 }], [{ 'count' => 1 }]])
    end

    it 'returns the five counts' do
      expect(named_query_attributes('ProjectStatusWidget')).to eq(
        [[{ 'count' => 4 }], [{ 'count' => 2 }], [{ 'count' => 1 }], [{ 'count' => 2 }], [{ 'count' => 1 }]]
      )
    end
  end
end
