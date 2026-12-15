# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Manual survey responses' do
  explanation 'Managers add a survey response they received offline, such as a paper form or a phone call.'

  before do
    header 'Content-Type', 'application/json'
    header_token_for user
    create(:idea_status_proposed)
  end

  let(:project) { create(:single_phase_native_survey_project) }
  let(:phase) { project.phases.first }
  let(:form) { create(:custom_form, participation_context: phase) }
  let!(:pet_field) { create(:custom_field_select, :with_options, resource: form, key: 'pet', required: true) }
  let!(:comment_field) { create(:custom_field_text, resource: form, key: 'comment') }
  let!(:location_field) { create(:custom_field_point, resource: form, key: 'location') }
  let(:phase_id) { phase.id }
  let(:user) { create(:admin) }

  def created_response
    Idea.find(response_data[:id])
  end

  def stored_answers
    CustomFieldValuesTransitionService.new.custom_field_values(created_response)
  end

  post 'web_api/v1/phases/:phase_id/manual_responses' do
    parameter :channel, "How the response came in. One of #{ManualSurveyResponseService::CHANNELS.join(', ')}. Defaults to paper."
    parameter :answers, 'The answers, by question key. Questions left out stay unanswered, even required ones.'

    let(:channel) { 'phone' }
    let(:answers) { { pet: 'option1', comment: 'Fix the swings' } }

    example_request 'Add a survey response received by phone' do
      assert_status 201
      expect(created_response).to have_attributes(
        channel: 'phone',
        publication_status: 'published',
        author_id: nil,
        anonymous: true,
        creation_phase_id: phase.id,
        typed_in_by_id: user.id
      )
      expect(stored_answers).to eq('pet' => 'option1', 'comment' => 'Fix the swings')
      expect(response_data.dig(:relationships, :typed_in_by, :data, :id)).to eq user.id
      expect(json_response_body[:included].pluck(:id)).to include user.id
    end

    example 'The response counts in the survey results', document: false do
      do_request

      results = Surveys::ResultsGenerator.new(phase).generate_results
      pet_answers = results[:results].find { it[:customFieldId] == pet_field.id }[:answers]
      expect(pet_answers.to_h { [it[:answer], it[:count]] }).to include('option1' => 1)
      expect(results[:totalSubmissions]).to eq 1
    end

    example 'The manager is not counted as a participant', document: false do
      do_request

      assert_status 201
      expect(ParticipantsService.new.project_participants(project)).not_to include(user)
    end

    example 'Nobody is notified', document: false do
      expect { do_request }
        .to not_have_enqueued_job(LogActivityJob)
        .and(not_change(Activity, :count))
        .and(not_change(Notification, :count))
        .and(not_change(EmailCampaigns::Delivery, :count))
      assert_status 201
    end

    context 'without a channel' do
      let(:channel) { nil }

      example_request 'A response without a channel came in on paper', document: false do
        assert_status 201
        expect(created_response.channel).to eq 'paper'
      end
    end

    context 'with a required question left empty' do
      let(:answers) { { comment: 'Only this part was filled in' } }

      example_request 'Add a partly filled in response', document: false do
        assert_status 201
        expect(stored_answers).to eq('comment' => 'Only this part was filled in')
      end
    end

    describe 'channels that are not typed in by hand' do
      using RSpec::Parameterized::TableSyntax

      where(:channel) { %w[online spreadsheet carrier_pigeon] }

      with_them do
        example_request '[error] Add a response with a channel that is not offline', document: false do
          assert_status 422
          expect(json_response_body.dig(:errors, :channel, 0, :error)).to eq 'inclusion'
          expect(Idea.count).to eq 0
        end
      end
    end

    context 'with the channel turned off for the phase' do
      let(:channel) { 'email' }

      before { phase.update!(channels: %w[paper]) }

      example_request '[error] Add a response from a channel that is turned off', document: false do
        assert_status 422
        expect(json_response_body.dig(:errors, :channel, 0, :error)).to eq 'disabled_on_phase'
        expect(Idea.count).to eq 0
      end
    end

    context 'with every channel turned off for the phase' do
      before { phase.update!(channels: []) }

      example_request 'Add a response by phone, which is always on', document: false do
        assert_status 201
        expect(created_response.channel).to eq 'phone'
      end
    end

    context 'with a question that cannot be typed in' do
      let(:answers) { { location: { type: 'Point', coordinates: [4.3, 50.8] } } }

      example_request '[error] Answer a question that cannot be typed in', document: false do
        assert_status 422
        expect(json_response_body.dig(:errors, :answers, 0)).to include(error: 'not_editable', keys: ['location'])
        expect(Idea.count).to eq 0
      end
    end

    context 'with an option the question does not have' do
      let(:answers) { { pet: 'unicorn' } }

      example_request '[error] Choose an option the question does not have', document: false do
        assert_status 422
        expect(json_response_body.dig(:errors, :answers, 0, :error)).to eq 'invalid'
        expect(Idea.count).to eq 0
      end
    end

    context 'when moderating the project' do
      let(:user) { create(:project_moderator, projects: [project]) }

      example_request 'Add a response as a project moderator' do
        assert_status 201
        expect(created_response.author_id).to be_nil
      end
    end

    context 'when moderating another project' do
      let(:user) { create(:project_moderator, projects: [create(:project)]) }

      example_request '[error] Add a response in a project one does not moderate' do
        assert_status 401
        expect(Idea.count).to eq 0
      end
    end

    context 'when a resident' do
      let(:user) { create(:user) }

      example_request '[error] Add a response as a resident' do
        assert_status 401
        expect(Idea.count).to eq 0
      end
    end

    context 'in an ideation phase' do
      let(:project) { create(:single_phase_ideation_project) }
      let(:answers) { {} }

      example_request '[error] Add a response to a phase that is not a survey', document: false do
        assert_status 401
        expect(Idea.count).to eq 0
      end
    end
  end
end
