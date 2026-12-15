# frozen_string_literal: true

require 'rails_helper'

RSpec.describe ReportBuilder::Queries::Analytics::ProjectStatus do
  subject(:query) { described_class.new(build(:user)) }

  describe '#run_query' do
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

    def counts(result)
      result.map { |rows| rows.first['count'] }
    end

    it 'returns the total, active, archived, finished and draft counts' do
      expect(counts(query.run_query)).to eq([4, 2, 1, 2, 1])
    end

    it 'returns only the archived and finished counts within a date range' do
      result = query.run_query(start_at: '2022-01-01', end_at: '2022-12-31')

      expect(counts(result)).to eq([0, 1])
    end

    it 'returns all five counts when only one date is given' do
      expect(counts(query.run_query(end_at: '2022-12-31'))).to eq([2, 1, 0, 1, 1])
    end

    it 'filters by project' do
      expect(counts(query.run_query(project_id: finished_project.id))).to eq([1, 1, 0, 1, 0])
    end

    it 'refuses a phase id, since it does not filter on it' do
      expect { query.run_query(phase_id: 'some-id') }.to raise_error(Pundit::NotAuthorizedError)
    end
  end
end
