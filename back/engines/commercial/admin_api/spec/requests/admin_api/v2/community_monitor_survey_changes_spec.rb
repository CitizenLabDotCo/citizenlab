# frozen_string_literal: true

require 'rails_helper'

describe AdminApi::V2::CommunityMonitorSurveysController, '#update' do
  let(:compass) { add_service_caller(name: 'compass:test') }
  let(:compass_host) { 'city.compass.test' }
  let(:tenant) { Tenant.current }
  let(:act) { { 'type' => 'user', 'email' => 'planner@city.test' } }
  let(:token) { service_token(compass, tenant: tenant.id, sub: compass_host, claims: { act: act }) }
  let(:path) { "/admin_api/v2/tenants/#{tenant.id}/community_monitor/survey" }
  let(:phase) { create(:community_monitor_project).phases.first }
  let!(:form) { phase.pmethod.create_default_form! }
  let(:new_id) { SecureRandom.uuid }
  let(:safety) { form.custom_fields.find_by(key: 'sense_of_safety') }

  before { link_tenant_to_compass(tenant_host: compass_host) }

  def push(questions, changed_at: form.reload.fields_last_updated_at.utc.iso8601, token: self.token)
    patch path,
      params: { survey: { fields_last_updated_at: changed_at, questions: questions }.compact },
      headers: { 'Authorization' => "Bearer #{token}" }, as: :json
  end

  def keys
    form.custom_fields.reload.order(:ordering).pluck(:key)
  end

  def expect_invalid(details)
    expect(response).to have_http_status(:unprocessable_entity)
    expect(response.parsed_body).to eq('error' => { 'code' => 'invalid', 'details' => details })
  end

  describe 'a new question' do
    it 'goes to the end of the page of its category, and the answer is the survey as it is now' do
      push [{ id: new_id, title_multiloc: { en: 'Support for people who need care' }, category: 'service_delivery' }]

      expect(response).to have_http_status(:ok)
      added = CustomField.find(new_id)
      expect(keys.each_cons(2)).to include([added.key, 'page_governance_and_trust'])
      expect(added).to have_attributes(
        input_type: 'sentiment_linear_scale', question_category: 'service_delivery', enabled: true, required: false,
        maximum: 5, ask_follow_up: true, linear_scale_label_1_multiloc: safety.linear_scale_label_1_multiloc
      )
      expect(response.parsed_body['survey']['questions'].find { |question| question['id'] == new_id }).to include(
        'standard' => false, 'category' => 'service_delivery', 'title_multiloc' => { 'en' => 'Support for people who need care' }
      )
      expect(response.parsed_body['survey']['fields_last_updated_at']).to eq form.reload.fields_last_updated_at.utc.iso8601
    end

    # The form builder takes the category of a question from its page.
    it 'gets a page of its own for the category `other`, which the next one shares' do
      other_id = SecureRandom.uuid

      push [{ id: new_id, title_multiloc: { en: 'Support for care' }, category: 'other' }]
      create(:custom_field_page, resource: form, key: nil).insert_at(form.custom_fields.count - 1)
      push [{ id: other_id, title_multiloc: { en: 'Street lights' }, category: 'other' }]

      expect(response).to have_http_status(:ok)
      page, first, second, admin_page, form_end = form.custom_fields.reload.order(:ordering).last(5)
      expect(page).to have_attributes(input_type: 'page', key: 'page_other', title_multiloc: include('en' => 'Other'))
      expect([first.id, second.id, admin_page.input_type, form_end.key]).to eq [new_id, other_id, 'page', 'form_end']
      expect(form.custom_fields.where(key: 'page_other').count).to eq 1
    end

    it 'gets the page of its category back when an admin removed it' do
      form.custom_fields.find_by(key: 'page_service_delivery').destroy!

      push [{ id: new_id, title_multiloc: { en: 'Street lights' }, category: 'service_delivery' }]

      expect(response).to have_http_status(:ok)
      expect(keys.last(3)).to eq ['page_service_delivery', CustomField.find(new_id).key, 'form_end']
      expect(form.custom_fields.find_by(key: 'page_service_delivery').code).to eq 'page_service_delivery'
    end

    it 'is not added twice when the request is sent again' do
      question = { id: new_id, title_multiloc: { en: 'Support for care' }, category: 'other' }
      push [question]

      expect { push [question] }.not_to change(CustomField, :count)
      expect(response).to have_http_status(:ok)
    end
  end

  describe 'a question of the survey' do
    it 'gets a new text in the given language and keeps its key and its other languages' do
      safety.update!(title_multiloc: { 'en' => 'Overall sense of safety', 'nl-BE' => 'Veiligheidsgevoel' })

      push [{ id: safety.id, title_multiloc: { en: 'Feeling safe in your neighbourhood' } }]

      expect(response).to have_http_status(:ok)
      expect(safety.reload).to have_attributes(
        key: 'sense_of_safety',
        title_multiloc: { 'en' => 'Feeling safe in your neighbourhood', 'nl-BE' => 'Veiligheidsgevoel' }
      )
    end

    it 'is switched off and on again' do
      push [{ id: safety.id, enabled: false, category: 'quality_of_life' }]
      expect(safety.reload.enabled).to be false

      push [{ id: safety.id, enabled: true }]
      expect(safety.reload.enabled).to be true
    end

    it 'keeps its category: the category follows the page of a question' do
      push [{ id: safety.id, category: 'service_delivery' }]

      expect_invalid('0' => { 'category' => [{ 'error' => 'cannot_change' }] })
      expect(safety.reload.question_category).to eq 'quality_of_life'
    end
  end

  # The save service deletes each field that it does not get, with its answers.
  it 'removes no field and no answer, whatever the request names' do
    create(:idea_status_proposed)
    answer = create(:native_survey_response, project: phase.project, creation_phase: phase)
    form.custom_fields.where(input_type: 'sentiment_linear_scale').find_each do |field|
      create(:custom_field_answer, answerable: answer, custom_field: field, value: 4)
    end
    field_ids = form.custom_fields.pluck(:id)
    answers = CustomFieldAnswer.count

    [
      [{ id: SecureRandom.uuid, title_multiloc: { en: 'Support for care' }, category: 'other' }],
      [{ id: safety.id, title_multiloc: { en: 'Feeling safe' } }],
      [{ id: safety.id, enabled: false }],
      [{ id: safety.id, enabled: false }, { id: SecureRandom.uuid, title_multiloc: { en: 'Street lights' }, category: 'service_delivery' }],
      [{ id: safety.id }],
      [{ id: 'not-an-id' }],
      []
    ].each do |questions|
      push questions

      expect(response.status).to be_in([200, 422])
      expect(form.custom_fields.reload.pluck(:id)).to include(*field_ids)
      expect(CustomFieldAnswer.count).to eq answers
    end
  end

  it 'logs the change of the form with the caller, no user and no address of a person' do
    expect { push [{ id: safety.id, enabled: false }] }
      .to have_enqueued_job(LogActivityJob).with(
        form, 'changed', nil, anything,
        hash_including(
          channel: 'admin_api',
          payload: { save_type: 'manual', caller: 'compass:test', subject: compass_host, actor: 'user' }.merge(
            pages: 4, fields: 11, params_size: nil, form_opened_at: nil, form_updated_at: anything
          )
        )
      )
  end

  describe 'refusals' do
    it 'refuses a survey that changed since the given time, and changes nothing' do
      push [{ id: safety.id, enabled: false }], changed_at: 1.day.ago.utc.iso8601

      expect(response).to have_http_status(:conflict)
      expect(response.parsed_body).to eq('error' => { 'code' => 'stale' })
      expect(safety.reload.enabled).to be true
    end

    it 'says `stale`, not `invalid`, for a request that was made for an older survey' do
      push [{ id: safety.id, category: 'service_delivery' }], changed_at: 1.day.ago.utc.iso8601

      expect(response).to have_http_status(:conflict)
      expect(response.parsed_body).to eq('error' => { 'code' => 'stale' })
    end

    it 'refuses while there is no survey' do
      form.custom_fields.destroy_all

      push [{ id: new_id, title_multiloc: { en: 'Support for care' }, category: 'other' }]

      expect(response).to have_http_status(:unprocessable_entity)
      expect(response.parsed_body).to eq('error' => { 'code' => 'no_survey' })
    end

    it 'refuses a request without the time of the last change or without questions' do
      patch path, params: { survey: { questions: [{ id: safety.id, enabled: false }] } },
        headers: { 'Authorization' => "Bearer #{token}" }, as: :json
      expect_invalid('fields_last_updated_at' => [{ 'error' => 'invalid' }])

      push []
      expect_invalid('questions' => [{ 'error' => 'blank' }])
    end

    it 'says which question is wrong and why, and changes nothing' do
      page = form.custom_fields.find_by(key: 'page_quality_of_life')

      push [
        { id: safety.id, enabled: false },
        { id: 'NOT-AN-ID', title_multiloc: { en: 'A' }, category: 'other' },
        { id: page.id, enabled: false },
        { id: new_id, title_multiloc: { en: 'A' } },
        { id: SecureRandom.uuid, category: 'other' },
        { id: SecureRandom.uuid, title_multiloc: { en: 'A' }, category: 'traffic' },
        { id: SecureRandom.uuid, title_multiloc: { 'xx' => 'A' }, category: 'other' },
        { id: SecureRandom.uuid, title_multiloc: { en: 'A' }, category: 'other', required: true },
        { id: SecureRandom.uuid, title_multiloc: { en: 'A' }, category: 'other', enabled: 'no' },
        { id: form.custom_fields.find_by(key: 'place_to_live').id, title_multiloc: { en: 'A good place', 'fr-FR': '' } }
      ]

      expect_invalid(
        '1' => { 'id' => [{ 'error' => 'invalid' }] },
        '2' => { 'id' => [{ 'error' => 'not_a_question' }] },
        '3' => { 'category' => [{ 'error' => 'blank' }] },
        '4' => { 'title_multiloc' => [{ 'error' => 'blank' }] },
        '5' => { 'category' => [{ 'error' => 'inclusion' }] },
        '6' => { 'title_multiloc' => [{ 'error' => 'invalid_locale' }] },
        '7' => { 'base' => [{ 'error' => 'unknown_attribute', 'value' => 'required' }] },
        '8' => { 'enabled' => [{ 'error' => 'invalid' }] },
        '9' => { 'title_multiloc' => [{ 'error' => 'blank' }] }
      )
      expect(safety.reload.enabled).to be true
    end

    it 'refuses the same id twice, and an id of a field of another form' do
      push [{ id: safety.id, enabled: false }, { id: safety.id, enabled: true }]
      expect_invalid('0' => { 'id' => [{ 'error' => 'duplicate' }] }, '1' => { 'id' => [{ 'error' => 'duplicate' }] })

      elsewhere = create(:custom_field_sentiment_linear_scale, resource: create(:custom_form))
      push [{ id: elsewhere.id, title_multiloc: { en: 'A' }, category: 'other' }]
      expect_invalid('0' => { 'id' => [{ 'error' => 'taken' }] })
    end

    it 'refuses a caller that is not a Compass caller' do
      other = add_service_caller(name: 'otherservice:test', key_id: 'other-1')

      push [{ id: safety.id, enabled: false }], token: service_token(other, tenant: tenant.id)

      expect(response).to have_http_status(:forbidden)
      expect(response.parsed_body).to eq('error' => { 'code' => 'tenant_not_linked' })
      expect(safety.reload.enabled).to be true
    end

    it 'refuses a tenant id in the path that is not the tenant of the token' do
      patch "/admin_api/v2/tenants/#{create(:tenant).id}/community_monitor/survey",
        params: { survey: {} }, headers: { 'Authorization' => "Bearer #{token}" }, as: :json

      expect(response).to have_http_status(:forbidden)
    end

    it 'has no PUT' do
      put path, params: { survey: {} }, headers: { 'Authorization' => "Bearer #{token}" }, as: :json

      expect(response).to have_http_status(:not_found)
    end
  end
end
