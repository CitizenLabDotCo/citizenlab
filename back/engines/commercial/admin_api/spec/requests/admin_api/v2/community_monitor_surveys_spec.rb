# frozen_string_literal: true

require 'rails_helper'

describe AdminApi::V2::CommunityMonitorSurveysController do
  let(:compass) { add_service_caller(name: 'compass:test') }
  let(:compass_host) { 'city.compass.test' }
  let(:tenant) { Tenant.current }
  let(:token) { service_token(compass, tenant: tenant.id, sub: compass_host) }

  before { link_tenant_to_compass(tenant_host: compass_host) }

  def read_survey(id: tenant.id)
    get "/admin_api/v2/tenants/#{id}/community_monitor/survey", headers: { 'Authorization' => "Bearer #{token}" }
  end

  def survey
    read_survey
    expect(response).to have_http_status(:ok)
    expect(response.parsed_body.keys).to eq %w[survey]
    response.parsed_body['survey']
  end

  context 'with a monitor that has its survey' do
    let(:phase) { create(:community_monitor_project).phases.first }
    let!(:form) { phase.pmethod.create_default_form! }

    it 'has the time of the last change, whether residents can answer and the questions, and nothing more' do
      expect(survey.keys).to eq %w[fields_last_updated_at accepting_submissions questions]
      expect(survey['fields_last_updated_at']).to eq form.reload.fields_last_updated_at.utc.iso8601
      expect(survey['questions']).to all(satisfy { |question| question.keys == %w[id key standard title_multiloc category enabled] })
    end

    it 'has the sentiment questions in the order of the survey, without the pages' do
      questions = survey['questions']

      expect(questions.pluck('key')).to eq %w[
        place_to_live sense_of_safety access_to_parks affordable_housing employment_opportunities
        quality_of_services overall_value cleanliness_and_maintenance
        trust_in_government responsiveness_of_officials transparency_of_money_spent
      ]
      expect(questions.pluck('id')).to eq(form.custom_fields.where(input_type: 'sentiment_linear_scale').order(:ordering).pluck(:id))
      expect(questions.first).to include(
        'standard' => true,
        'title_multiloc' => form.custom_fields.find_by(key: 'place_to_live').title_multiloc,
        'category' => 'quality_of_life',
        'enabled' => true
      )
      expect(questions.pluck('category').uniq).to eq %w[quality_of_life service_delivery governance_and_trust]
    end

    it 'says which questions the city added, and which are switched off' do
      create(
        :custom_field_sentiment_linear_scale,
        resource: form, key: 'support_for_care', title_multiloc: { 'en' => 'Support for people who need care' }, question_category: nil
      )
      form.custom_fields.find_by(key: 'sense_of_safety').update!(enabled: false)

      by_key = survey['questions'].index_by { |question| question['key'] }

      expect(by_key['support_for_care']).to include('standard' => false, 'category' => 'other', 'enabled' => true)
      expect(by_key['sense_of_safety']).to include('standard' => true, 'enabled' => false)
    end

    it 'leaves out a question of another type' do
      create(:custom_field_text, resource: form, key: 'remarks')

      expect(survey['questions'].pluck('key')).not_to include('remarks')
    end

    it 'gives the same ids on each read' do
      first_read = survey['questions'].pluck('id')
      second_read = survey['questions'].pluck('id')

      expect(second_read).to eq first_read
    end

    it 'refuses a tenant id in the path that is not the tenant of the token' do
      read_survey(id: create(:tenant).id)

      expect(response).to have_http_status(:forbidden)
      expect(response.parsed_body).to eq('error' => { 'code' => 'tenant_not_linked' })
    end

    it 'refuses a caller that is not a Compass caller' do
      other = add_service_caller(name: 'otherservice:test', key_id: 'other-1')

      get "/admin_api/v2/tenants/#{tenant.id}/community_monitor/survey",
        headers: { 'Authorization' => "Bearer #{service_token(other, tenant: tenant.id)}" }

      expect(response).to have_http_status(:forbidden)
      expect(response.parsed_body).to eq('error' => { 'code' => 'tenant_not_linked' })
    end

    it 'refuses a call without a token' do
      get "/admin_api/v2/tenants/#{tenant.id}/community_monitor/survey"

      expect(response).to have_http_status(:unauthorized)
      expect(response.parsed_body).to eq('error' => { 'code' => 'invalid_token' })
    end

    it 'has no other verb' do
      post "/admin_api/v2/tenants/#{tenant.id}/community_monitor/survey", headers: { 'Authorization' => "Bearer #{token}" }

      expect(response).to have_http_status(:not_found)
    end
  end

  describe 'no survey' do
    it 'is null while the monitor is off' do
      expect(survey).to be_nil
    end

    it 'is null while the monitor has no project' do
      SettingsService.new.activate_feature!('community_monitor')

      expect(survey).to be_nil
    end

    it 'is null while the form has no saved field: its default fields get a new id on each read' do
      create(:community_monitor_project)

      expect(survey).to be_nil
    end

    it 'is null after the monitor is switched off again' do
      create(:community_monitor_project).phases.first.pmethod.create_default_form!
      SettingsService.new.deactivate_feature!('community_monitor')

      expect(survey).to be_nil
    end
  end
end
