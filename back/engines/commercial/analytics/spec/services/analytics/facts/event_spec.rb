# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Analytics::MultipleQueries, '#run' do
  before_all do
    # Using UTC explicitly, because (unfortunately) the fact_events view uses UTC
    # instead of the tenant timezone when converting timestamps to dates.
    times = [
      Time.utc(2022, 9, 1),
      Time.utc(2022, 9, 15),
      Time.utc(2022, 10, 1)
    ]

    times.each do |time|
      create(:dimension_date, date: time.to_date)
      create(:event, start_at: time, end_at: time)
    end
  end

  it 'groups events by start month' do
    results = run_fact_query({
      fact: 'event',
      groups: 'dimension_date_start.month',
      aggregations: {
        all: 'count'
      }
    })
    expect(results).to contain_exactly({ 'dimension_date_start.month' => '2022-09', 'count' => 2 }, { 'dimension_date_start.month' => '2022-10', 'count' => 1 })
  end
end
