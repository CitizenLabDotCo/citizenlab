# frozen_string_literal: true

require 'rails_helper'

RSpec.describe ReportBuilder::Queries::Analytics::EmailDeliveries do
  subject(:query) { described_class.new(build(:user)) }

  describe '#run_query' do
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

    def stats(result)
      result.first(3).map(&:first)
    end

    it 'returns the total, custom and automated counts, and the deliveries by month' do
      result = query.run_query

      expect(stats(result)).to eq([
        { 'count' => 4 },
        { 'count' => 3, 'count_campaign_id' => 2 },
        { 'count' => 1, 'count_campaign_id' => 1 }
      ])
      expect(result.last).to contain_exactly(
        {
          'dimension_date_sent.month' => '2022-09',
          'automated' => false,
          'count' => 2,
          'first_dimension_date_sent_month' => '2022-09'
        },
        {
          'dimension_date_sent.month' => '2022-10',
          'automated' => false,
          'count' => 1,
          'first_dimension_date_sent_month' => '2022-10'
        },
        {
          'dimension_date_sent.month' => '2022-10',
          'automated' => true,
          'count' => 1,
          'first_dimension_date_sent_month' => '2022-10'
        }
      )
    end

    it 'groups the deliveries by the given resolution' do
      result = query.run_query(resolution: 'day')

      expect(result.last.pluck('first_dimension_date_sent_date').uniq)
        .to contain_exactly(september.to_date, october.to_date)
    end

    it 'filters by the day the email was sent' do
      result = query.run_query(start_at: '2022-09-15', end_at: '2022-10-31')

      expect(stats(result).pluck('count')).to eq([2, 1, 1])
    end

    it 'filters by project' do
      result = query.run_query(project_id: project_campaign.context_id)

      expect(stats(result).pluck('count')).to eq([2, 2, 0])
    end

    it 'leaves out the deliveries to admins and moderators when asked' do
      result = query.run_query(exclude_admins_and_moderators: true)

      expect(stats(result).pluck('count')).to eq([3, 2, 1])
    end

    it 'refuses a phase id, since it does not filter on it' do
      expect { query.run_query(phase_id: 'some-id') }.to raise_error(Pundit::NotAuthorizedError)
    end
  end
end
