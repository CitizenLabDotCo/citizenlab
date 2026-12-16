# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Community monitor', admin_api: true do
  before do
    header 'Content-Type', 'application/json'
    header 'Authorization', ENV.fetch('ADMIN_API_TOKEN')
    header 'tenant', Tenant.current.id
  end

  get 'admin_api/community_monitor/widget_question' do
    parameter :question, 'The id of the question to show. Without it, the first question of the survey.', required: false

    let(:phase) { create(:community_monitor_project).phases.first }
    let(:form) { create(:custom_form, participation_context: phase) }
    let!(:first_page) { create(:custom_field_page, resource: form) }
    let!(:first_question) { create(:custom_field_sentiment_linear_scale, resource: form) }
    let!(:second_question) do
      create(:custom_field_sentiment_linear_scale, resource: form, title_multiloc: { 'en' => 'Safety in my neighbourhood' })
    end
    let!(:later_page) { create(:custom_field_page, resource: form) }
    let!(:later_question) { create(:custom_field_sentiment_linear_scale, resource: form) }

    example 'Get the chosen question of an open monitor' do
      do_request(question: second_question.id)

      expect(status).to eq 200
      expect(json_parse(response_body)).to eq(
        survey_path: "/projects/community-monitor/surveys/new/#{phase.id}",
        question: {
          id: second_question.id,
          title_multiloc: { en: 'Safety in my neighbourhood' },
          answers: [
            { value: 1, label_multiloc: { en: 'Strongly disagree' } },
            { value: 2, label_multiloc: { en: 'Disagree' } },
            { value: 3, label_multiloc: { en: 'Neutral' } },
            { value: 4, label_multiloc: { en: 'Agree' } },
            { value: 5, label_multiloc: { en: 'Strongly agree' } }
          ]
        }
      )
    end

    example 'Get the first question when the chosen one cannot be shown' do
      do_request(question: later_question.id)

      expect(json_parse(response_body).dig(:question, :id)).to eq first_question.id
    end

    # The survey page is where a resident learns that the monitor is closed.
    example 'Get the question of a monitor that takes no responses too' do
      phase.update!(submission_enabled: false)
      do_request

      expect(json_parse(response_body)).to include(
        survey_path: "/projects/community-monitor/surveys/new/#{phase.id}",
        question: include(id: first_question.id)
      )
    end

    example 'Get nothing from a platform whose monitor is switched off' do
      SettingsService.new.deactivate_feature! 'community_monitor'
      do_request

      expect(json_parse(response_body)).to eq(survey_path: nil, question: nil)
    end
  end
end
