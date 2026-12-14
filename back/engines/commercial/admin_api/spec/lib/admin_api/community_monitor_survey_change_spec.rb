# frozen_string_literal: true

require 'rails_helper'

describe AdminApi::CommunityMonitorSurveyChange do
  let(:phase) { create(:community_monitor_project).phases.first }
  let!(:form) { phase.pmethod.create_default_form! }
  let(:safety) { form.custom_fields.find_by(key: 'sense_of_safety') }
  let(:new_id) { SecureRandom.uuid }
  let(:new_question) { { id: new_id, title_multiloc: { en: 'Support for care' }, category: 'governance_and_trust' } }

  def change(questions, phase: self.phase)
    survey = { fields_last_updated_at: form.reload.fields_last_updated_at.utc.iso8601, questions: questions }
    described_class.new(survey, activity_payload: { caller: 'compass:test' }, phase: phase)
  end

  def keys
    form.custom_fields.reload.order(:ordering).pluck(:key)
  end

  it 'keeps each field that the request does not name, in its place' do
    before = keys

    change([{ id: safety.id, enabled: false }]).call

    expect(keys).to eq before
    expect(safety.reload.enabled).to be false
  end

  it 'puts a new question at the end of the page of its category' do
    change([new_question]).call

    expect(keys.last(2)).to eq [CustomField.find(new_id).key, 'form_end']
    expect(keys.index('transparency_of_money_spent')).to eq keys.size - 3
  end

  it 'gives a new question the scale and the follow-up of a question of the survey' do
    safety.update!(linear_scale_label_1_multiloc: { 'en' => 'Not at all' })
    form.custom_fields.where(input_type: 'sentiment_linear_scale').where.not(id: safety.id).destroy_all

    change([new_question]).call

    expect(CustomField.find(new_id)).to have_attributes(
      maximum: safety.maximum, ask_follow_up: true, linear_scale_label_1_multiloc: { 'en' => 'Not at all' }
    )
  end

  it 'gives a new question the scale of the default questions when the survey has no question' do
    form.custom_fields.where(input_type: 'sentiment_linear_scale').destroy_all

    change([new_question]).call

    expect(CustomField.find(new_id)).to have_attributes(maximum: 5, ask_follow_up: true)
    expect(CustomField.find(new_id).linear_scale_label_5_multiloc).to be_present
  end

  it 'adds a question to a survey that has only its end page' do
    form.custom_fields.where.not(key: 'form_end').destroy_all

    change([new_question.merge(category: 'other')]).call

    expect(keys).to eq ['page_other', CustomField.find(new_id).key, 'form_end']
  end

  it 'refuses with `no_survey` without a phase' do
    expect { change([new_question], phase: nil).call }
      .to raise_error(described_class::Refused) { |error| expect(error.code).to eq 'no_survey' }
  end

  it 'refuses with `invalid` and saves nothing when one question is wrong' do
    questions = [{ id: safety.id, enabled: false }, { id: new_id, category: 'other' }]

    expect { change(questions).call }.to raise_error(described_class::Refused) { |error|
      expect(error.code).to eq 'invalid'
      expect(error.details).to eq('1' => { title_multiloc: [{ error: 'blank' }] })
    }
    expect(safety.reload.enabled).to be true
  end

  it 'gives an error of the save service at the place of its question in the request' do
    elsewhere = create(:custom_field_sentiment_linear_scale, resource: create(:custom_form))
    questions = [{ id: safety.id, enabled: false }, { id: elsewhere.id, title_multiloc: { en: 'A' }, category: 'other' }]

    expect { change(questions).call }.to raise_error(described_class::Refused) { |error|
      expect(error.details).to eq('1' => { id: [{ error: 'taken' }] })
    }
  end

  it 'never gives the save service a list without a saved field' do
    survey_change = change([{ id: safety.id, enabled: false }])
    allow(survey_change).to receive(:all_fields).and_return([])

    expect { survey_change.call }.to raise_error(RuntimeError, /would delete the fields/)
    expect(form.custom_fields.reload.count).to eq 15
  end
end
