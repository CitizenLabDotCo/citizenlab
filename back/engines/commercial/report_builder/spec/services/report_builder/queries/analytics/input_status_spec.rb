# frozen_string_literal: true

require 'rails_helper'

RSpec.describe ReportBuilder::Queries::Analytics::InputStatus do
  subject(:query) { described_class.new(build(:user)) }

  describe '#run_query' do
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

    def status_counts(result)
      result.last.to_h { |row| [row['dimension_status.id'], row['count']] }
    end

    it 'returns the feedback totals and the published inputs by status' do
      feedback_rows, status_rows = query.run_query

      expect(feedback_rows).to match([
        {
          'sum_feedback_none' => 2,
          'sum_feedback_official' => 1,
          'sum_feedback_status_change' => 0,
          'avg_feedback_time_taken' => be_present
        }
      ])
      expect(status_rows).to contain_exactly(
        {
          'dimension_status.id' => proposed.id,
          'count' => 2,
          'first_dimension_status_title_multiloc' => proposed.title_multiloc,
          'first_dimension_status_color' => proposed.color
        },
        {
          'dimension_status.id' => accepted.id,
          'count' => 1,
          'first_dimension_status_title_multiloc' => accepted.title_multiloc,
          'first_dimension_status_color' => accepted.color
        }
      )
    end

    it 'filters by the day the input was created' do
      result = query.run_query(start_at: '2022-09-10', end_at: '2022-09-30')

      expect(status_counts(result)).to eq({ proposed.id => 1 })
      expect(result.first.first).to include('sum_feedback_none' => 1, 'sum_feedback_official' => 0)
    end

    it 'filters by project' do
      expect(status_counts(query.run_query(project_id: project.id))).to eq({ proposed.id => 1 })
    end

    it 'leaves out the inputs of admins and moderators when asked' do
      result = query.run_query(exclude_admins_and_moderators: true)

      expect(status_counts(result)).to eq({ proposed.id => 1, accepted.id => 1 })
    end

    it 'does not count proposals' do
      create(:proposals_status)
      create(:proposal, created_at: times[0])

      expect(status_counts(query.run_query)).to eq({ proposed.id => 2, accepted.id => 1 })
    end

    it 'keeps anonymous inputs when leaving out admins and moderators' do
      create(:idea, created_at: times[0], idea_status: proposed, author: nil)

      result = query.run_query(exclude_admins_and_moderators: true)

      expect(status_counts(result)).to eq({ proposed.id => 2, accepted.id => 1 })
    end

    it 'returns empty totals and no statuses when no input matches' do
      feedback_rows, status_rows = query.run_query(start_at: '2021-01-01', end_at: '2021-01-31')

      expect(feedback_rows).to eq([
        {
          'sum_feedback_none' => nil,
          'sum_feedback_official' => nil,
          'sum_feedback_status_change' => nil,
          'avg_feedback_time_taken' => nil
        }
      ])
      expect(status_rows).to eq([])
    end

    it 'refuses a phase id, since it does not filter on it' do
      expect { query.run_query(phase_id: 'some-id') }.to raise_error(Pundit::NotAuthorizedError)
    end
  end
end
