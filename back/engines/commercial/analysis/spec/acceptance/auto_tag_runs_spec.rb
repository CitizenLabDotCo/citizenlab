# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Auto-tag runs' do
  explanation 'Managers auto-tag the inputs they list with an AI analysis method. The tags are applied ' \
              'straight away as auto tags, which only moderators see.'

  before do
    header 'Content-Type', 'application/json'
    header_token_for user
    SettingsService.new.activate_feature!('analysis')
    SettingsService.new.activate_feature!('advanced_autotagging')
  end

  let(:project) { create(:single_phase_ideation_project) }
  let(:phase) { project.phases.first }
  let!(:parking) { create(:input_topic, project:, title_multiloc: { 'en' => 'Parking' }) }
  let!(:idea) { create(:idea, project:, phases: [phase]) }
  let!(:other_idea) { create(:idea, project:, phases: [phase]) }
  let(:moderator) { create(:project_moderator, projects: [project]) }
  let(:user) { moderator }

  post 'web_api/v1/phases/:phase_id/auto_tag_run' do
    with_options scope: :auto_tag_run do
      parameter :auto_tagging_method, 'One of nlp_topic, label_classification, few_shot_classification, sentiment, controversial or language', required: true
      parameter :topic_ids, 'The project tags to classify into, for label_classification and few_shot_classification', required: false
    end
    parameter :filters, 'The parameters of the ideas index that list the inputs to tag, e.g. `projects`, `phase` or `search`', required: false

    let(:phase_id) { phase.id }
    let(:auto_tagging_method) { 'sentiment' }
    let(:filters) { { projects: [project.id], phase: phase.id } }

    example 'Auto-tag the listed inputs' do
      expect { do_request }.to have_enqueued_job(Analysis::AutoTagJob)

      assert_status 201
      run = Analysis::AutoTagRun.find(response_data[:id])
      expect(run).to have_attributes(status: 'queued', user: moderator, auto_tagging_method: 'sentiment')
      expect(run.input_ids).to contain_exactly(idea.id, other_idea.id)
      expect(run.analysis).to eq Analysis::MainAnalysisFinder.new(phase).find
      expect(response_data[:attributes]).to include(status: 'queued', inputs_count: 2, auto_tagging_method: 'sentiment')
    end

    context 'when the list is filtered' do
      let(:filters) { { projects: [project.id], phase: phase.id, input_topics: [parking.id] } }

      before { idea.input_topics << parking }

      example 'Auto-tag the filtered inputs only', document: false do
        do_request

        assert_status 201
        expect(Analysis::AutoTagRun.last.input_ids).to eq [idea.id]
      end
    end

    context 'by label' do
      let(:auto_tagging_method) { 'label_classification' }
      let(:topic_ids) { [parking.id] }

      example 'Classify the inputs into the picked tags', document: false do
        do_request

        assert_status 201
        task = Analysis::AutoTagRun.last.background_task
        expect(Analysis::Tag.where(id: task.tags_ids).pluck(:name, :tag_type)).to eq [%w[Parking custom]]
      end

      context 'when the analysis has an AI-made tag of the same name' do
        before do
          analysis = Analysis::MainAnalysisFinder.new(phase).find_or_create(moderator)
          create(:tag, analysis:, name: 'Parking', tag_type: 'nlp_topic')
        end

        example_request '[error] Classify into a tag whose name an AI-made tag has', document: false do
          assert_status 422
          expect(json_response_body.dig(:errors, :topic_ids, 0, :error)).to eq 'name_taken'
          expect(Analysis::AutoTagRun.count).to eq 0
        end
      end

      context 'without tags' do
        let(:topic_ids) { [] }

        example_request '[error] Classify without tags', document: false do
          assert_status 422
          expect(json_response_body.dig(:errors, :topic_ids, 0, :error)).to eq 'blank'
        end
      end
    end

    context 'by example, when a tag has no example' do
      let(:auto_tagging_method) { 'few_shot_classification' }
      let(:topic_ids) { [parking.id] }

      example_request '[error] Classify by example without examples', document: false do
        assert_status 422
        expect(json_response_body.dig(:errors, :topic_ids, 0, :error)).to eq 'no_examples'
      end
    end

    context 'with platform tags' do
      let(:auto_tagging_method) { 'platform_topic' }

      example_request '[error] Auto-tag with platform tags, which are the project tags already', document: false do
        assert_status 422
      end
    end

    example '[error] Auto-tag while a run is going on', document: false do
      Analysis::AutoTagService.start!(phase:, user:, auto_tagging_method: 'language', input_ids: [idea.id], analysis: Analysis::MainAnalysisFinder.new(phase).find_or_create(user))
      do_request

      assert_status 422
      expect(json_response_body.dig(:errors, :base, 0, :error)).to eq 'already_running'
    end

    context 'when the user does not manage the project' do
      let(:user) { create(:project_moderator) }

      example_request '[error] Auto-tag in a project the user does not manage' do
        assert_status 401
        expect(Analysis::AutoTagRun.count).to eq 0
      end
    end

    context 'when advanced auto-tagging is off' do
      before { SettingsService.new.deactivate_feature!('advanced_autotagging') }

      example_request '[error] Auto-tag without advanced auto-tagging', document: false do
        assert_status 401
      end

      context 'by label' do
        let(:auto_tagging_method) { 'label_classification' }
        let(:topic_ids) { [parking.id] }

        example_request '[error] Classify by label without advanced auto-tagging', document: false do
          assert_status 401
          expect(Analysis::AutoTagRun.count).to eq 0
        end
      end
    end

    context 'when AI analysis is off' do
      before do
        SettingsService.new.deactivate_feature!('advanced_autotagging')
        SettingsService.new.deactivate_feature!('analysis')
      end

      example_request '[error] Auto-tag without AI analysis', document: false do
        assert_status 401
      end
    end
  end

  get 'web_api/v1/phases/:phase_id/auto_tag_run' do
    let(:phase_id) { phase.id }

    example 'Get the latest run of the phase, with its progress' do
      analysis = Analysis::MainAnalysisFinder.new(phase).find_or_create(user)
      Analysis::AutoTagService.start!(phase:, user:, auto_tagging_method: 'language', input_ids: [idea.id], analysis:)
      latest = Analysis::AutoTagService.start!(phase:, user:, auto_tagging_method: 'sentiment', input_ids: [idea.id], analysis:)
      latest.update!(status: 'in_progress')
      latest.background_task.update!(state: 'in_progress', started_at: Time.current, progress: 0.5)
      do_request

      assert_status 200
      expect(response_data[:id]).to eq latest.id
      expect(response_data[:attributes]).to include(status: 'in_progress', progress: 0.5, auto_tagging_method: 'sentiment', inputs_count: 1)
    end

    example 'Get a run that failed partway, with how far it got', document: false do
      analysis = Analysis::MainAnalysisFinder.new(phase).find_or_create(user)
      run = Analysis::AutoTagService.start!(phase:, user:, auto_tagging_method: 'sentiment', input_ids: [idea.id], analysis:)
      run.update!(status: 'failed', done_count: 0)
      do_request

      assert_status 200
      expect(response_data[:attributes]).to include(status: 'failed', done_count: 0, inputs_count: 1, progress: nil)
    end

    example_request 'Get nothing when the phase has no run', document: false do
      assert_status 204
    end

    context 'when the user does not manage the project' do
      let(:user) { create(:project_moderator) }

      example_request '[error] Get the run of a project the user does not manage', document: false do
        assert_status 401
      end
    end
  end
end
