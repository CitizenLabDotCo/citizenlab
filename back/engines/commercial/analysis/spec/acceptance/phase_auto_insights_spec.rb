# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Phase auto-insights' do
  explanation 'For the Insights of a phase: how much more or less than average people with an answer to a ' \
              'demographic question post, like or dislike the ideas of each auto tag, or take part in them.'

  before do
    header 'Content-Type', 'application/json'
    header_token_for user
    SettingsService.new.activate_feature!('analysis')
    SettingsService.new.activate_feature!('auto_insights')
    allow_any_instance_of(ParticipantsService).to receive(:project_participants_count).and_return(40)
  end

  let!(:gender) { create(:custom_field_gender, :with_options) }
  let(:project) { create(:single_phase_ideation_project) }
  let(:phase) { project.phases.first }
  let(:analysis) { Analysis::MainAnalysisFinder.new(phase).find_or_create(create(:admin)) }
  let!(:cycling) { create(:tag, analysis:, name: 'Cycling') }
  let!(:safety) { create(:tag, analysis:, name: 'Safety') }
  let(:moderator) { create(:project_moderator, projects: [project]) }
  let(:user) { moderator }
  let(:phase_id) { phase.id }

  before do
    %w[male female].product([cycling, safety]).each do |gender_key, topic|
      10.times do
        author = create(:user, custom_field_answers: [build(:custom_field_answer, custom_field: gender, value: gender_key)])
        # Men post about cycling and women about safety, three times as often.
        count = (gender_key == 'male') == (topic == cycling) ? 3 : 1
        create_list(:idea, count, project:, phases: [phase], author:).each { |idea| create(:tagging, tag: topic, input: idea) }
      end
    end
  end

  get 'web_api/v1/phases/:phase_id/auto_insights' do
    example 'List the findings and what the comparison can show' do
      do_request

      assert_status 200
      attributes = response_data[:attributes]
      expect(attributes).to include(
        participants_count: 40,
        enough_participants: true,
        tags_count: 2,
        units: %w[inputs likes dislikes participants],
        custom_fields: [{ id: gender.id, title_multiloc: { en: 'gender' } }]
      )
      expect(attributes[:findings]).to include(
        a_hash_including(
          unit: 'inputs',
          count: 30,
          tag: { id: cycling.id, name: 'Cycling' },
          bin: a_hash_including(answer_multiloc: a_hash_including(en: 'Male')),
          custom_field: { id: gender.id, title_multiloc: { en: 'gender' } }
        )
      )
      expect(attributes[:findings].first[:idea_ids].size).to eq attributes[:findings].first[:count]
    end

    context 'with fewer than 30 participants in the project' do
      before { allow_any_instance_of(ParticipantsService).to receive(:project_participants_count).and_return(29) }

      example 'List no findings', document: false do
        do_request

        assert_status 200
        expect(response_data[:attributes]).to include(enough_participants: false, findings: [])
      end
    end

    context 'when auto-insights are not in the plan' do
      before { SettingsService.new.deactivate_feature!('auto_insights') }

      example_request '[error] List the findings', document: false do
        assert_status 401
      end
    end

    context 'as a resident' do
      let(:user) { create(:user) }

      example_request '[error] List the findings', document: false do
        assert_status 401
      end
    end
  end

  get 'web_api/v1/phases/:phase_id/auto_insights/heatmap' do
    parameter :unit, 'What is counted: inputs, likes, dislikes or participants', required: true
    parameter :custom_field_id, 'The demographic question whose answers are the columns', required: true

    let(:unit) { 'inputs' }
    let(:custom_field_id) { gender.id }

    example 'Compare the auto tags by a demographic question' do
      do_request

      assert_status 200
      attributes = response_data[:attributes]
      expect(attributes[:unit]).to eq 'inputs'
      expect(attributes[:tags]).to eq [{ id: cycling.id, name: 'Cycling' }, { id: safety.id, name: 'Safety' }]
      expect(attributes[:bins].map { |bin| bin[:answer_multiloc][:en] }).to eq %w[Male Female Unspecified]
      expect(attributes[:cells].size).to eq 6

      male_bin = attributes[:bins].first[:id]
      expect(attributes[:cells].find { |cell| cell[:tag_id] == cycling.id && cell[:bin_id] == male_bin }).to include(
        count: 30,
        lift: 1.5
      )
    end

    context 'with an unknown unit' do
      let(:unit) { 'votes' }

      example_request '[error] Compare the auto tags', document: false do
        assert_status 422
        expect(json_response_body.dig(:errors, :unit, 0, :error)).to eq 'inclusion'
      end
    end

    context 'with a question the phase does not ask' do
      let(:custom_field_id) { create(:custom_field_text, resource_type: 'User').id }

      example_request '[error] Compare the auto tags', document: false do
        assert_status 422
        expect(json_response_body.dig(:errors, :custom_field_id, 0, :error)).to eq 'inclusion'
      end
    end
  end
end
