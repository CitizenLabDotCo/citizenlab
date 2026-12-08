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
end
