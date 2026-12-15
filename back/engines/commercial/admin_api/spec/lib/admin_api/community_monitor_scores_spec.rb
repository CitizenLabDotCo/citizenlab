# frozen_string_literal: true

require 'rails_helper'

describe AdminApi::CommunityMonitorScores do
  subject(:scores) { described_class.new(phase).to_a }

  let(:phase) { create(:community_monitor_survey_phase) }
  let(:form) { create(:custom_form, participation_context: phase) }
  let!(:safety) { create(:custom_field_sentiment_linear_scale, resource: form, question_category: 'quality_of_life') }
  let!(:trust) { create(:custom_field_sentiment_linear_scale, resource: form, question_category: 'governance_and_trust') }

  def exclude_staff!(value)
    settings = AppConfiguration.instance.settings
    settings['core']['exclude_admins_and_moderators_from_statistics'] = value
    AppConfiguration.instance.update_column(:settings, settings)
  end

  def score(question, period)
    scores.find { |row| row[:question_id] == question.id && row[:period] == period }
  end

  before do
    create(:idea_status_proposed)
    [
      [Time.utc(2026, 2, 10, 12), create(:user), { safety => 2, trust => 3 }],
      [Time.utc(2026, 3, 5, 12), create(:admin), { safety => 5, trust => 5 }],
      [Time.utc(2026, 3, 20, 12), nil, { safety => 1 }],
      [Time.utc(2026, 5, 2, 12), create(:user), { safety => 4, trust => 1 }],
      [Time.utc(2026, 5, 20, 12), create(:project_moderator), { safety => 1 }],
      [Time.utc(2026, 6, 20, 12), create(:user), { safety => 1, trust => 1 }, { publication_status: 'submitted' }]
    ].each do |created_at, author, answers, attributes = {}|
      response = create(:native_survey_response, project: phase.project, creation_phase: phase, author: author, created_at: created_at, **attributes)
      answers.each { |field, value| create(:custom_field_answer, answerable: response, custom_field: field, value: value) }
    end
  end

  it 'gives the average and the number of answers per question and quarter, oldest first' do
    expect(scores.pluck(:period)).to eq %w[2026-Q1 2026-Q1 2026-Q2 2026-Q2]
    expect(scores).to all(satisfy { |row| row.keys == %i[question_id period average answers] })
    expect(score(safety, '2026-Q1')).to include(average: 2.7, answers: 3)
    expect(score(trust, '2026-Q1')).to include(average: 4.0, answers: 2)
    expect(score(safety, '2026-Q2')).to include(average: 2.5, answers: 2)
    expect(score(trust, '2026-Q2')).to include(average: 1.0, answers: 1)
  end

  it 'leaves out the answers of admins and moderators when the platform setting says so' do
    exclude_staff!(true)

    expect(score(safety, '2026-Q1')).to include(average: 1.5, answers: 2)
    expect(score(trust, '2026-Q1')).to include(average: 3.0, answers: 1)
    expect(score(safety, '2026-Q2')).to include(average: 4.0, answers: 1)
  end

  where(:exclude_staff) { [[false], [true]] }

  with_them do
    it 'gives the averages of the dashboard' do
      exclude_staff!(exclude_staff)
      dashboard = Surveys::AverageGenerator.new(
        phase, input_type: 'sentiment_linear_scale', exclude_admins_and_moderators: exclude_staff
      ).field_averages_by_quarter

      from_scores = scores.to_h { |row| [[row[:question_id], row[:period].delete('Q')], row[:average]] }
      from_dashboard = dashboard.flat_map do |question_id, quarters|
        quarters.reject { |_, average| average.zero? }.map { |quarter, average| [[question_id, quarter], average] }
      end.to_h

      expect(from_scores).to eq from_dashboard
    end
  end

  it 'is empty without a phase' do
    expect(described_class.new(nil).to_a).to eq []
  end
end
