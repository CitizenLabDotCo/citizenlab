# frozen_string_literal: true

require 'rails_helper'

describe AdminApi::CommunityMonitorSurvey do
  subject(:survey) { described_class.new(phase) }

  let(:phase) { create(:community_monitor_project).phases.first }

  context 'without a phase' do
    let(:phase) { nil }

    it 'has no survey' do
      expect(survey).not_to be_saved
      expect(survey.to_h).to be_nil
    end
  end

  context 'with a form that has no saved field' do
    it 'has no survey' do
      expect(survey).not_to be_saved
      expect(survey.to_h).to be_nil
    end
  end

  context 'with the default form' do
    let!(:form) { phase.pmethod.create_default_form! }

    it 'gives the time of the last change in UTC' do
      form.update_column(:fields_last_updated_at, Time.zone.parse('2026-12-10 10:12:44 +01:00'))

      expect(described_class.new(phase.reload).to_h[:fields_last_updated_at]).to eq '2026-12-10T09:12:44Z'
    end

    it 'says whether residents can answer' do
      phase.update!(submission_enabled: false)
      expect(survey.to_h[:accepting_submissions]).to be false

      phase.update!(submission_enabled: true)

      expect(described_class.new(phase.reload).to_h[:accepting_submissions]).to be true
    end

    it 'gives each question with fixed attributes' do
      field = form.custom_fields.find_by(key: 'trust_in_government')

      expect(survey.to_h[:questions]).to include(
        id: field.id,
        key: 'trust_in_government',
        standard: true,
        title_multiloc: field.title_multiloc,
        category: 'governance_and_trust',
        enabled: true
      )
    end

    it 'keeps the order of the survey after a question moves' do
      form.custom_fields.find_by(key: 'sense_of_safety').move_to_bottom

      keys = survey.to_h[:questions].pluck(:key)

      expect(keys.last).to eq 'sense_of_safety'
      expect(keys.size).to eq 11
    end

    it 'does not say `standard` for an added question with a new key' do
      create(:custom_field_sentiment_linear_scale, resource: form, key: 'support_for_care')

      added = survey.to_h[:questions].find { |question| question[:key] == 'support_for_care' }

      expect(added).to include(standard: false, enabled: true)
    end

    it 'saves no field when it reads the default keys' do
      expect { survey.to_h }.not_to change(CustomField, :count)
    end
  end
end
