# frozen_string_literal: true

require 'rails_helper'

describe AdminApi::CommunityMonitorHealth do
  subject(:health) { described_class.new(phase).to_a }

  let(:phase) { create(:community_monitor_survey_phase) }
  let(:form) { create(:custom_form, participation_context: phase) }
  let!(:safety) { create(:custom_field_sentiment_linear_scale, resource: form, question_category: 'quality_of_life') }
  let!(:trust) { create(:custom_field_sentiment_linear_scale, resource: form, question_category: 'governance_and_trust') }

  def exclude_staff!(value)
    settings = AppConfiguration.instance.settings
    settings['core']['exclude_admins_and_moderators_from_statistics'] = value
    AppConfiguration.instance.update_column(:settings, settings)
  end

  before do
    create(:idea_status_proposed)
    [
      [Time.utc(2026, 2, 10, 12), create(:user), { safety => 2, trust => 3 }],
      [Time.utc(2026, 3, 5, 12), create(:admin), { safety => 5, trust => 5 }],
      [Time.utc(2026, 3, 20, 12), nil, { safety => 1 }],
      [Time.utc(2026, 5, 2, 12), create(:user), { safety => 4, trust => 1 }],
      [Time.utc(2026, 5, 20, 12), create(:project_moderator), { safety => 1 }],
      [Time.utc(2026, 6, 20, 12), create(:user), { safety => 1, trust => 1 }, { publication_status: 'submitted' }],
      [Time.utc(2026, 8, 20, 12), create(:user), {}]
    ].each do |created_at, author, answers, attributes = {}|
      response = create(:native_survey_response, project: phase.project, creation_phase: phase, author: author, created_at: created_at, **attributes)
      answers.each { |field, value| create(:custom_field_answer, answerable: response, custom_field: field, value: value) }
    end
  end

  it 'gives per quarter the average over all answers, the answers per value and the average per category, oldest first' do
    expect(health).to eq [
      {
        period: '2026-Q1', average: 3.2, counts: { 1 => 1, 2 => 1, 3 => 1, 4 => 0, 5 => 2 },
        categories: { 'quality_of_life' => 2.7, 'governance_and_trust' => 4.0 }
      },
      {
        period: '2026-Q2', average: 2.0, counts: { 1 => 2, 2 => 0, 3 => 0, 4 => 1, 5 => 0 },
        categories: { 'quality_of_life' => 2.5, 'governance_and_trust' => 1.0 }
      }
    ]
  end

  it 'leaves out the answers of admins and moderators when the platform setting says so' do
    exclude_staff!(true)

    expect(health).to eq [
      {
        period: '2026-Q1', average: 2.0, counts: { 1 => 1, 2 => 1, 3 => 1, 4 => 0, 5 => 0 },
        categories: { 'quality_of_life' => 1.5, 'governance_and_trust' => 3.0 }
      },
      {
        period: '2026-Q2', average: 2.5, counts: { 1 => 1, 2 => 0, 3 => 0, 4 => 1, 5 => 0 },
        categories: { 'quality_of_life' => 4.0, 'governance_and_trust' => 1.0 }
      }
    ]
  end

  where(:exclude_staff) { [[false], [true]] }

  with_them do
    it 'gives the numbers of the health score widget of the dashboard' do
      exclude_staff!(exclude_staff)
      dashboard = Surveys::AverageGenerator.new(
        phase, input_type: 'sentiment_linear_scale', exclude_admins_and_moderators: exclude_staff
      ).summary_averages_by_quarter

      health.each do |row|
        quarter = row[:period].delete('Q')
        expect(row[:average]).to eq dashboard.dig(:overall, :averages, quarter)
        expect(row[:counts]).to eq dashboard.dig(:overall, :totals, quarter)
        expect(row[:categories]).to eq(dashboard.dig(:categories, :averages).transform_values { |averages| averages[quarter] }.reject { |_, average| average.to_f.zero? })
      end
    end
  end

  it 'is empty without a phase' do
    expect(described_class.new(nil).to_a).to eq []
  end
end
