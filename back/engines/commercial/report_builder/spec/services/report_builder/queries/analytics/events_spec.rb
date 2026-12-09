# frozen_string_literal: true

require 'rails_helper'

RSpec.describe ReportBuilder::Queries::Analytics::Events do
  subject(:query) { described_class.new(build(:user)) }

  describe '#run_query' do
    let_it_be(:today) { Time.now.utc.to_date }
    let_it_be(:past_times) { [Time.utc(2022, 9, 1), Time.utc(2022, 9, 15), Time.utc(2022, 10, 1)] }
    let_it_be(:future_time) { Time.utc(today.year + 1, 6, 1) }
    let_it_be(:past_events) { past_times.map { |time| create(:event, start_at: time, end_at: time) } }

    let(:own_ranges) do
      {
        upcoming_start_at: today.to_s,
        upcoming_end_at: (today + 4.years).to_s,
        completed_start_at: '2010-01-01',
        completed_end_at: today.to_s
      }
    end

    before_all do
      [*past_times, future_time, today].each { |time| create(:dimension_date, date: time.to_date) }
      create(:event, start_at: future_time, end_at: future_time)
    end

    def counts(result)
      result.map { |rows| rows.first['count'] }
    end

    it 'returns the total, upcoming and completed counts' do
      expect(counts(query.run_query(**own_ranges))).to eq([4, 1, 3])
    end

    it 'returns only the total and completed counts within a date range' do
      result = query.run_query(
        **own_ranges,
        start_at: today.to_s,
        end_at: today.to_s,
        completed_start_at: '2022-09-10',
        completed_end_at: '2022-12-31'
      )

      expect(counts(result)).to eq([4, 2])
    end

    it 'filters the total by the day the event was created' do
      result = query.run_query(**own_ranges, end_at: (today - 1.day).to_s)

      expect(counts(result)).to eq([0, 1, 3])
    end

    it 'filters by project' do
      result = query.run_query(**own_ranges, project_id: past_events.first.project_id)

      expect(counts(result)).to eq([1, 0, 1])
    end

    it 'filters by several projects' do
      project_ids = past_events.first(2).map(&:project_id)

      expect(counts(query.run_query(**own_ranges, project_id: project_ids))).to eq([2, 0, 2])
    end

    it 'leaves an event whose start date is not in the dates table out of the upcoming count' do
      create(:event, start_at: future_time + 1.year, end_at: future_time + 1.year)

      expect(counts(query.run_query(**own_ranges))).to eq([5, 1, 3])
    end

    describe 'date props' do
      it 'accepts dates as Date objects' do
        expect(counts(query.run_query(**own_ranges, end_at: today - 1.day))).to eq([0, 1, 3])
      end

      it 'ignores a blank date' do
        expect(counts(query.run_query(**own_ranges, end_at: ''))).to eq([4, 1, 3])
      end

      it 'raises for a date that cannot be parsed' do
        expect { query.run_query(**own_ranges, end_at: 'garbage') }.to raise_error(RuntimeError)
      end

      it 'matches nothing for a parseable word that is not a date' do
        expect(counts(query.run_query(**own_ranges, start_at: 'Monday'))).to eq([0, 1, 3])
      end
    end

    it 'refuses a phase id, since it does not filter on it' do
      expect { query.run_query(phase_id: 'some-id') }.to raise_error(Pundit::NotAuthorizedError)
    end
  end
end
