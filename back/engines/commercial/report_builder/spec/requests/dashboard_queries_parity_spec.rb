# frozen_string_literal: true

require 'rails_helper'

# Compares each named dashboard query with the same query sent to the analytics
# endpoint. The two return the same data for as long as both exist.
describe ReportBuilder::WebApi::V1::GraphDataUnitsController do
  let(:headers) { { 'Cookie' => auth_cookie(create(:admin)) } }

  # The front end's analytics client sends lists in the bracket format
  # ("query[][fact]=...").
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

  shared_examples 'matches the analytics endpoint, with and without the role exclusion' do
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

    include_examples 'matches the analytics endpoint, with and without the role exclusion'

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

        include_examples 'matches the analytics endpoint, with and without the role exclusion'
      end

      context "with a project and #{dates.presence || 'no dates'}" do
        let(:analytics) { analytics_attributes(front_end_query(**dates, project_id: finished_project.id)) }
        let(:named) { named_query_attributes('ProjectStatusWidget', dates.merge(project_id: finished_project.id)) }

        include_examples 'matches the analytics endpoint, with and without the role exclusion'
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

  describe 'EventsStatsWidget' do
    let_it_be(:today) { Time.now.utc.to_date }
    let_it_be(:past_times) { [Time.utc(2022, 9, 1), Time.utc(2022, 9, 15), Time.utc(2022, 10, 1)] }
    let_it_be(:future_time) { Time.utc(today.year + 1, 6, 1) }
    let_it_be(:past_events) { past_times.map { |time| create(:event, start_at: time, end_at: time) } }

    before_all do
      [*past_times, future_time, today].each { |time| create(:dimension_date, date: time.to_date) }
      create(:event, start_at: future_time, end_at: future_time)
    end

    # The shape of the dates the front end computes: upcoming runs from today to
    # a far future day, completed from the start date (or a far past day) to the
    # end date (or today). Relative dates keep the spec working on any day.
    def date_ranges(start_at: nil, end_at: nil)
      {
        upcoming_start_at: today.to_s,
        upcoming_end_at: (today + 4.years).to_s,
        completed_start_at: start_at || (today - 16.years).to_s,
        completed_end_at: end_at || today.to_s
      }
    end

    def front_end_query(start_at: nil, end_at: nil, project_id: nil)
      ranges = date_ranges(start_at: start_at, end_at: end_at)

      total, upcoming, completed = [
        ['dimension_date_created', start_at, end_at],
        ['dimension_date_start', ranges[:upcoming_start_at], ranges[:upcoming_end_at]],
        ['dimension_date_end', ranges[:completed_start_at], ranges[:completed_end_at]]
      ].map do |dimension, from, to|
        filters = {
          "#{dimension}.date": { from: from, to: to }.compact.presence,
          'dimension_project.id': project_id
        }.compact

        { fact: 'event', aggregations: { all: 'count' }, filters: filters.presence }.compact
      end

      start_at && end_at ? [total, completed] : [total, upcoming, completed]
    end

    # Later than the future event, which is in the coming year.
    far_future = (Time.now.utc.to_date + 2.years).to_s

    [
      {},
      { start_at: '2022-09-10', end_at: far_future },
      { start_at: '2022-09-10' },
      { end_at: far_future }
    ].each do |dates|
      context "with #{dates.presence || 'no dates'}" do
        let(:analytics) { analytics_attributes(front_end_query(**dates)) }
        let(:named) { named_query_attributes('EventsStatsWidget', dates.merge(date_ranges(**dates))) }

        include_examples 'matches the analytics endpoint, with and without the role exclusion'
      end

      context "with a project and #{dates.presence || 'no dates'}" do
        let(:project_id) { past_events.last.project_id }
        let(:analytics) { analytics_attributes(front_end_query(**dates, project_id: project_id)) }
        let(:named) do
          named_query_attributes('EventsStatsWidget', dates.merge(date_ranges(**dates), project_id: project_id))
        end

        include_examples 'matches the analytics endpoint, with and without the role exclusion'
      end
    end

    it 'returns the total, upcoming and completed counts' do
      expect(named_query_attributes('EventsStatsWidget', date_ranges)).to eq(
        [[{ 'count' => 4 }], [{ 'count' => 1 }], [{ 'count' => 3 }]]
      )
    end

    it 'counts the events completed within a date range' do
      dates = { start_at: '2022-09-10', end_at: (today + 2.years).to_s }

      expect(named_query_attributes('EventsStatsWidget', dates.merge(date_ranges(**dates)))).to eq(
        [[{ 'count' => 4 }], [{ 'count' => 3 }]]
      )
    end
  end

  describe 'InvitationsWidget' do
    let_it_be(:today) { Time.now.utc.to_date }

    # The front end compares with the last 30, 7 or 1 days, up to today.
    let(:compared_period) { { compare_start_at: (today - 30.days).to_s, compare_end_at: today.to_s } }

    before_all do
      noon = ->(date) { date.to_time(:utc) + 12.hours }
      dates = [Date.new(2022, 8, 1), Date.new(2022, 9, 1), today - 5.days, today - 2.days]
      dates.each { |date| create(:dimension_date, date: date) }

      create(:invite, created_at: noon[dates[0]])
      create(:invite, created_at: noon[dates[1]])
      create(:accepted_invite, created_at: noon[dates[1]], accepted_at: noon[dates[1]])

      create(:invite, created_at: noon[dates[2]])
      create(:accepted_invite, created_at: noon[dates[2]], accepted_at: noon[dates[3]])
      create(
        :accepted_invite,
        invitee: create(:admin, invite_status: 'accepted'),
        created_at: noon[dates[2]],
        accepted_at: noon[dates[3]]
      )
    end

    def front_end_query(start_at: nil, end_at: nil)
      period = [start_at, end_at]
      compared = compared_period.values_at(:compare_start_at, :compare_end_at)

      total, total_compared, pending, accepted, accepted_compared = [
        [period, nil],
        [compared, nil],
        [period, 'pending'],
        [period, 'accepted'],
        [compared, 'accepted']
      ].map do |(from, to), invite_status|
        dimension = invite_status == 'accepted' ? 'dimension_date_accepted' : 'dimension_date_invited'
        filters = {
          'dimension_user.invite_status': invite_status,
          "#{dimension}.date": { from: from, to: to }.compact.presence
        }.compact

        { fact: 'registration', aggregations: { all: 'count' }, filters: filters.presence }.compact
      end

      if start_at && end_at
        [total, total_compared, accepted, accepted_compared]
      else
        [total, total_compared, pending, accepted, accepted_compared]
      end
    end

    [
      {},
      { start_at: '2022-08-01', end_at: '2022-09-30' },
      { start_at: '2022-08-01' },
      { end_at: '2022-09-30' }
    ].each do |dates|
      context "with #{dates.presence || 'no dates'}" do
        let(:analytics) { analytics_attributes(front_end_query(**dates)) }
        let(:named) { named_query_attributes('InvitationsWidget', dates.merge(compared_period)) }

        include_examples 'matches the analytics endpoint, with and without the role exclusion'
      end
    end

    it 'returns the counts, with those of the compared period' do
      props = compared_period.merge(start_at: '2022-08-01')

      expect(named_query_attributes('InvitationsWidget', props)).to eq(
        [[{ 'count' => 6 }], [{ 'count' => 3 }], [{ 'count' => 3 }], [{ 'count' => 3 }], [{ 'count' => 2 }]]
      )
    end
  end

  describe 'InputStatusWidget' do
    let_it_be(:times) { [Time.utc(2022, 9, 1, 12), Time.utc(2022, 9, 15, 12), Time.utc(2022, 10, 1, 12)] }
    let_it_be(:proposed) { create(:idea_status_proposed) }
    let_it_be(:accepted) { create(:idea_status, code: 'accepted', color: '#04884C') }
    let_it_be(:project) { create(:project) }

    before_all do
      Analytics::PopulateDimensionsService.populate_types
      times.each { |time| create(:dimension_date, date: time.to_date) }

      create(:idea, created_at: times[0], idea_status: proposed, project: project)
      create(:idea, created_at: times[1], idea_status: proposed, author: create(:admin))
      idea_with_feedback = create(:idea, created_at: times[2], idea_status: accepted)
      create(:official_feedback, idea: idea_with_feedback, created_at: times[2] + 2.days)
      create(:idea, created_at: times[2], publication_status: 'draft', idea_status: proposed)
    end

    def front_end_query(start_at: nil, end_at: nil, project_id: nil)
      filters = {
        'dimension_type.name': 'idea',
        publication_status: 'published',
        'dimension_project.id': project_id,
        'dimension_date_created.date': { from: start_at, to: end_at }.compact.presence
      }.compact

      [
        {
          fact: 'post',
          aggregations: {
            feedback_none: 'sum',
            feedback_official: 'sum',
            feedback_status_change: 'sum',
            feedback_time_taken: 'avg'
          },
          filters: filters
        },
        {
          fact: 'post',
          groups: 'dimension_status.id',
          aggregations: {
            all: 'count',
            'dimension_status.title_multiloc': 'first',
            'dimension_status.color': 'first'
          },
          filters: filters
        }
      ]
    end

    # The rows by status come back in no set order.
    def sorted(attributes)
      feedback_rows, status_rows = attributes
      [feedback_rows, status_rows.sort_by { |row| row['dimension_status.id'] }]
    end

    [
      {},
      { start_at: '2022-09-10', end_at: '2022-12-31' },
      { start_at: '2022-09-10' },
      { end_at: '2022-09-30' }
    ].each do |dates|
      context "with #{dates.presence || 'no dates'}" do
        let(:analytics) { sorted(analytics_attributes(front_end_query(**dates))) }
        let(:named) { sorted(named_query_attributes('InputStatusWidget', dates)) }

        include_examples 'matches the analytics endpoint, with and without the role exclusion'
      end

      context "with a project and #{dates.presence || 'no dates'}" do
        let(:analytics) { sorted(analytics_attributes(front_end_query(**dates, project_id: project.id))) }
        let(:named) { sorted(named_query_attributes('InputStatusWidget', dates.merge(project_id: project.id))) }

        include_examples 'matches the analytics endpoint, with and without the role exclusion'
      end
    end

    it 'returns the feedback totals and the inputs by status' do
      feedback_rows, status_rows = named_query_attributes('InputStatusWidget')

      expect(feedback_rows.first).to include('sum_feedback_none' => 2, 'sum_feedback_official' => 1)
      expect(status_rows.to_h { |row| [row['dimension_status.id'], row['count']] })
        .to eq({ proposed.id => 2, accepted.id => 1 })
    end
  end

  describe 'EmailDeliveriesWidget' do
    let_it_be(:september) { Time.utc(2022, 9, 1, 12) }
    let_it_be(:october) { Time.utc(2022, 10, 1, 12) }
    let_it_be(:project_campaign) { create(:manual_project_participants_campaign) }

    before_all do
      [september, october].each { |time| create(:dimension_date, date: time.to_date) }

      create(:delivery, sent_at: september)
      create(:delivery, sent_at: september, campaign: project_campaign)
      create(:delivery, sent_at: october, campaign: project_campaign, user: create(:admin))
      create(:delivery, sent_at: october, campaign: create(:comment_on_idea_you_follow_campaign))
    end

    def front_end_query(resolution:, start_at: nil, end_at: nil, project_id: nil)
      shared_filters = {
        'dimension_date_sent.date': { from: start_at, to: end_at }.compact.presence,
        'dimension_project.id': project_id
      }.compact
      date_group = "dimension_date_sent.#{{ 'month' => 'month', 'week' => 'week', 'day' => 'date' }.fetch(resolution)}"

      [
        { fact: 'email_delivery', filters: shared_filters.presence, aggregations: { all: 'count' } },
        {
          fact: 'email_delivery',
          filters: { automated: false, **shared_filters },
          aggregations: { all: 'count', campaign_id: 'count' }
        },
        {
          fact: 'email_delivery',
          filters: { automated: true, **shared_filters },
          aggregations: { all: 'count', campaign_id: 'count' }
        },
        {
          fact: 'email_delivery',
          filters: shared_filters.presence,
          groups: [date_group, 'automated'],
          aggregations: { all: 'count', date_group => 'first' }
        }
      ].map(&:compact)
    end

    # The time series rows come back in no set order.
    def sorted(attributes)
      *stats, time_series = attributes
      [*stats, time_series.sort_by { |row| row.values.map(&:to_s) }]
    end

    [
      { resolution: 'month' },
      { resolution: 'week' },
      { resolution: 'day' },
      { resolution: 'month', start_at: '2022-09-15', end_at: '2022-10-31' },
      { resolution: 'month', start_at: '2022-09-15' },
      { resolution: 'month', end_at: '2022-09-15' }
    ].each do |props|
      context "with #{props}" do
        let(:analytics) { sorted(analytics_attributes(front_end_query(**props))) }
        let(:named) { sorted(named_query_attributes('EmailDeliveriesWidget', props)) }

        include_examples 'matches the analytics endpoint, with and without the role exclusion'
      end

      context "with a project and #{props}" do
        let(:project_id) { project_campaign.context_id }
        let(:analytics) { sorted(analytics_attributes(front_end_query(**props, project_id: project_id))) }
        let(:named) { sorted(named_query_attributes('EmailDeliveriesWidget', props.merge(project_id: project_id))) }

        include_examples 'matches the analytics endpoint, with and without the role exclusion'
      end
    end

    it 'returns the total, custom and automated counts' do
      total, custom, automated, time_series = named_query_attributes('EmailDeliveriesWidget', { resolution: 'month' })

      expect([total, custom, automated].map { |rows| rows.first['count'] }).to eq([4, 3, 1])
      expect(time_series.size).to eq(3)
    end
  end
end
