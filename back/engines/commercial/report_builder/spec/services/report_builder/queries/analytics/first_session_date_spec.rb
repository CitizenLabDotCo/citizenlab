# frozen_string_literal: true

require 'rails_helper'

RSpec.describe ReportBuilder::Queries::Analytics::FirstSessionDate do
  subject(:query) { described_class.new(build(:user)) }

  describe '#run_query' do
    let(:first_date) { Date.new(2022, 9, 1) }
    let(:last_date) { Date.new(2022, 10, 1) }

    before do
      [first_date, last_date].each { |date| create(:dimension_date, date: date) }
      create(:session, created_at: last_date.to_time(:utc))
      create(:session, created_at: first_date.to_time(:utc), user_id: create(:admin).id)
    end

    it 'returns the number of sessions and the date of the first one' do
      expect(query.run_query).to eq(
        [{ 'count' => 2, 'min_dimension_date_created_date' => first_date }]
      )
    end

    it 'leaves out the sessions of admins and moderators when asked' do
      expect(query.run_query(exclude_admins_and_moderators: true)).to eq(
        [{ 'count' => 1, 'min_dimension_date_created_date' => last_date }]
      )
    end

    it 'returns no date when there are no sessions' do
      ImpactTracking::Session.delete_all

      expect(query.run_query).to eq(
        [{ 'count' => 0, 'min_dimension_date_created_date' => nil }]
      )
    end

    it 'refuses a project or phase id, since it filters on neither' do
      expect { query.run_query(project_id: 'some-id') }.to raise_error(Pundit::NotAuthorizedError)
      expect { query.run_query(phase_id: 'some-id') }.to raise_error(Pundit::NotAuthorizedError)
    end
  end
end
