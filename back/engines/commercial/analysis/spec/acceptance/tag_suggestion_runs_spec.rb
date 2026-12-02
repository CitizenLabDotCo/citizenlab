# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Tag suggestion runs' do
  explanation 'Managers ask AI which project tags fit the inputs they list, review the suggestions ' \
              'and keep the ones they agree with. A run keeps input ids and tag names, never input text.'

  before do
    header 'Content-Type', 'application/json'
    header_token_for user
    SettingsService.new.activate_feature!('analysis')
  end

  let(:project) { create(:single_phase_ideation_project) }
  let(:phase) { project.phases.first }
  let!(:parking) { create(:input_topic, project:, title_multiloc: { 'en' => 'Parking' }) }
  let!(:old_idea) { create(:idea, project:, created_at: 2.days.ago) }
  let!(:new_idea) { create(:idea, project:, created_at: 1.day.ago) }
  let!(:other_idea) { create(:idea, project:, created_at: 3.days.ago) }
  let(:moderator) { create(:project_moderator, projects: [project]) }
  let(:user) { moderator }

  post 'web_api/v1/phases/:phase_id/tag_suggestion_runs' do
    parameter :filters, 'The parameters of the ideas index that list the inputs to read, e.g. `projects`, `phase`, `search` or `input_topics`', required: false

    let(:phase_id) { phase.id }
    let(:filters) { { projects: [project.id], phase: phase.id } }

    example 'Start a run on the listed inputs, the most recent first' do
      expect { do_request }.to have_enqueued_job(Analysis::TagSuggestionJob)

      assert_status 201
      run = Analysis::TagSuggestionRun.find(response_data[:id])
      expect(run).to have_attributes(status: 'queued', user: moderator, input_ids: [new_idea.id, old_idea.id, other_idea.id], total_count: 3)
      expect(response_data[:attributes]).to include(status: 'queued', inputs_count: 3, total_count: 3)
    end

    context 'when the list is filtered' do
      let(:filters) { { projects: [project.id], phase: phase.id, input_topics: [parking.id] } }

      before { old_idea.input_topics << parking }

      example 'Start a run on the filtered inputs only', document: false do
        do_request

        assert_status 201
        expect(Analysis::TagSuggestionRun.last.input_ids).to eq [old_idea.id]
      end
    end

    example 'Read only the most recent inputs when there are too many', document: false do
      stub_const('Analysis::TagSuggestionRun::MAX_INPUTS', 2)
      do_request

      assert_status 201
      expect(response_data[:attributes]).to include(inputs_count: 2, total_count: 3)
      expect(Analysis::TagSuggestionRun.last.input_ids).to eq [new_idea.id, old_idea.id]
    end

    example 'Delete expired runs when starting a run', document: false do
      expired = Analysis::TagSuggestionRun.create!(phase:, locale: 'en', created_at: 25.hours.ago)
      do_request

      assert_status 201
      expect(Analysis::TagSuggestionRun.exists?(expired.id)).to be false
    end

    context 'when the user does not manage the project' do
      let(:user) { create(:project_moderator) }

      example_request '[error] Start a run in a project the user does not manage' do
        assert_status 401
        expect(Analysis::TagSuggestionRun.count).to eq 0
      end
    end

    context 'when AI analysis is off' do
      before { SettingsService.new.deactivate_feature!('analysis') }

      example_request '[error] Start a run without AI analysis', document: false do
        assert_status 401
      end
    end
  end

  get 'web_api/v1/tag_suggestion_runs/:id' do
    let(:run) do
      Analysis::TagSuggestionRun.create!(
        phase:,
        locale: 'en',
        status: 'succeeded',
        input_ids: [new_idea.id, old_idea.id],
        total_count: 2,
        suggestions: [{ 'topic_id' => parking.id, 'input_ids' => [new_idea.id] }, { 'name' => 'Cycling', 'input_ids' => [old_idea.id] }]
      )
    end
    let(:id) { run.id }

    example_request 'Get a run with its suggestions' do
      assert_status 200
      expect(response_data[:attributes]).to include(
        status: 'succeeded',
        suggestions: [{ topic_id: parking.id, input_ids: [new_idea.id] }, { name: 'Cycling', input_ids: [old_idea.id] }],
        input_titles: { new_idea.id.to_sym => new_idea.title_multiloc['en'], old_idea.id.to_sym => old_idea.title_multiloc['en'] }
      )
    end

    example 'A run is gone after a day', document: false do
      run.update!(created_at: 25.hours.ago)
      do_request

      assert_status 404
    end

    context 'when the user does not manage the project' do
      let(:user) { create(:project_moderator) }

      example_request '[error] Get a run of a project the user does not manage', document: false do
        assert_status 401
      end
    end
  end

  post 'web_api/v1/tag_suggestion_runs/:id/accept' do
    parameter :suggestions, 'The suggestions to apply: `{ topic_id, input_ids }` for an existing tag or `{ name, input_ids }` for a new one. Inputs the run did not suggest for that tag are ignored.', required: true

    let(:run) do
      Analysis::TagSuggestionRun.create!(
        phase:,
        locale: 'en',
        status: 'succeeded',
        input_ids: [new_idea.id, old_idea.id, other_idea.id],
        total_count: 3,
        suggestions: [
          { 'topic_id' => parking.id, 'input_ids' => [new_idea.id, old_idea.id] },
          { 'name' => 'Cycling', 'input_ids' => [old_idea.id, other_idea.id] },
          { 'name' => 'Trees', 'input_ids' => [other_idea.id] }
        ]
      )
    end
    let(:id) { run.id }
    let(:suggestions) do
      [
        { topic_id: parking.id, input_ids: [new_idea.id, other_idea.id] },
        { name: 'Cycling', input_ids: [old_idea.id, other_idea.id] }
      ]
    end

    example 'Apply the kept suggestions, creating the kept new tags' do
      expect { do_request }.to change(InputTopic, :count).by(1)

      assert_status 204
      cycling = project.input_topics.find_by!("title_multiloc->>'en' = 'Cycling'")
      expect(cycling.internal).to be true
      expect(parking.reload.internal).to be false
      expect(new_idea.reload.input_topics).to eq [parking]
      expect(old_idea.reload.input_topics).to eq [cycling]
      # Parking was not suggested for this input, so it is left out.
      expect(other_idea.reload.input_topics).to eq [cycling]
      expect(Analysis::TagSuggestionRun.exists?(run.id)).to be false
    end

    context 'when a tag of the new name exists by now' do
      let!(:cycling) { create(:input_topic, project:, title_multiloc: { 'en' => 'cycling' }) }

      example 'Use the existing tag instead of creating another one', document: false do
        expect { do_request }.not_to change(InputTopic, :count)

        assert_status 204
        expect(old_idea.reload.input_topics).to eq [cycling]
      end
    end

    context 'when a suggestion is not part of the run' do
      let(:suggestions) do
        [
          { topic_id: parking.id, input_ids: [new_idea.id] },
          { name: 'Benches', input_ids: [new_idea.id] }
        ]
      end

      example_request '[error] Apply a suggestion the run did not make', document: false do
        assert_status 404
        expect(new_idea.reload.input_topics).to be_empty
        expect(Analysis::TagSuggestionRun.exists?(run.id)).to be true
      end
    end

    context 'when the run is still going' do
      before { run.update!(status: 'in_progress') }

      example_request '[error] Apply the suggestions of an unfinished run', document: false do
        assert_status 422
        expect(json_response_body.dig(:errors, :base, 0, :error)).to eq 'not_ready'
      end
    end

    context 'when the user does not manage the project' do
      let(:user) { create(:project_moderator) }

      example_request '[error] Apply suggestions in a project the user does not manage', document: false do
        assert_status 401
        expect(new_idea.reload.input_topics).to be_empty
      end
    end
  end
end
