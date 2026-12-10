# frozen_string_literal: true

require 'rails_helper'

RSpec.describe ReportBuilder::Queries::Analytics::Invitations do
  subject(:query) { described_class.new(build(:user)) }

  describe '#run_query' do
    let_it_be(:today) { Time.now.utc.to_date }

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

    def counts(result)
      result.map { |rows| rows.first['count'] }
    end

    it 'returns the total, pending and accepted counts, with those of the compared period' do
      result = query.run_query(**compared_period, start_at: '2022-08-01')

      expect(counts(result)).to eq([6, 3, 3, 3, 2])
    end

    it 'leaves out the pending count within a date range' do
      result = query.run_query(**compared_period, start_at: '2022-08-01', end_at: '2022-09-30')

      expect(counts(result)).to eq([3, 3, 1, 2])
    end

    it 'leaves out invited admins and moderators when asked' do
      result = query.run_query(**compared_period, start_at: '2022-08-01', exclude_admins_and_moderators: true)

      expect(counts(result)).to eq([5, 2, 3, 2, 1])
    end

    it 'refuses a project or phase id, since it filters on neither' do
      expect { query.run_query(project_id: 'some-id') }.to raise_error(Pundit::NotAuthorizedError)
      expect { query.run_query(phase_id: 'some-id') }.to raise_error(Pundit::NotAuthorizedError)
    end
  end
end
