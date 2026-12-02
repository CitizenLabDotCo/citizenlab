# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Phase questions' do
  explanation 'Managers ask AI a question about the inputs they list in the input manager. The answer cites ' \
              'the inputs it is based on as `[<input id>]`. Questions are kept on the analysis that covers the ' \
              'phase, together with the questions asked in the AI analysis screens.'

  before do
    header 'Content-Type', 'application/json'
    header_token_for user
    SettingsService.new.activate_feature!('analysis')
    SettingsService.new.activate_feature!('ask_a_question')
  end

  let(:project) { create(:single_phase_ideation_project) }
  let(:phase) { project.phases.first }
  let(:phase_id) { phase.id }
  let!(:parking) { create(:input_topic, project:) }
  let!(:old_idea) { create(:idea, project:, created_at: 2.days.ago) }
  let!(:new_idea) { create(:idea, project:, created_at: 1.day.ago) }
  let!(:other_idea) { create(:idea, project:, created_at: 3.days.ago) }
  let(:moderator) { create(:project_moderator, projects: [project]) }
  let(:user) { moderator }

  post 'web_api/v1/phases/:phase_id/questions' do
    parameter :question, 'The question', required: true
    parameter :filters, 'The parameters of the ideas index that list the inputs to ask about, e.g. `projects`, `phase`, `search` or `input_topics`', required: false

    let(:question) { 'What do people ask for most?' }
    let(:filters) { { projects: [project.id], phase: phase.id } }

    example 'Ask a question about the listed inputs' do
      expect { do_request }.to have_enqueued_job(Analysis::CitedQuestionJob)

      assert_status 201
      expect(response_data[:attributes]).to include(question:, status: 'queued', answer: nil, inputs_count: 3, capped: false)
      expect(json_response_body[:meta]).to eq({ listed_count: 3 })

      asked = Analysis::Question.find(response_data[:id])
      expect(asked.inputs_ids).to eq [new_idea.id, old_idea.id, other_idea.id]
      expect(asked.analysis).to have_attributes(project:, main_custom_field: nil)
    end

    example 'Keep the question on the analysis the AI analysis screens use', document: false do
      analysis = Analysis::MainAnalysisFinder.new(phase).find_or_create(moderator)
      expect { do_request }.not_to change(Analysis::Analysis, :count)

      expect(Analysis::Question.find(response_data[:id]).analysis).to eq analysis
    end

    context 'when the list is filtered' do
      let(:filters) { { projects: [project.id], phase: phase.id, input_topics: [parking.id] } }

      before { old_idea.input_topics << parking }

      example 'Ask about the filtered inputs only', document: false do
        do_request

        assert_status 201
        expect(Analysis::Question.find(response_data[:id]).inputs_ids).to eq [old_idea.id]
      end
    end

    example 'Ask about the most recent inputs only when there are too many', document: false do
      stub_const('Analysis::CitedQuestionService::MAX_INPUTS', 2)
      do_request

      assert_status 201
      expect(response_data[:attributes]).to include(inputs_count: 2, capped: true)
      expect(json_response_body[:meta]).to eq({ listed_count: 3 })
      expect(Analysis::Question.find(response_data[:id]).inputs_ids).to eq [new_idea.id, old_idea.id]
    end

    context 'when nothing is listed' do
      let(:filters) { { projects: [project.id], phase: phase.id, search: 'nothing matches this' } }

      example_request '[error] Ask about an empty list', document: false do
        assert_status 422
        expect(json_response_body.dig(:errors, :base, 0, :error)).to eq 'no_inputs'
      end
    end

    context 'in a survey phase' do
      let(:project) { create(:single_phase_native_survey_project) }
      let(:form) { create(:custom_form, participation_context: phase) }
      let!(:comment_field) { create(:custom_field_text, resource: form, key: 'comment') }
      let!(:old_idea) do
        create(:idea_status_proposed)
        create(:native_survey_response, project:, creation_phase: phase, custom_field_answers: [
          build(:custom_field_answer, custom_field: comment_field, value: 'More benches')
        ])
      end
      let!(:new_idea) { nil }
      let!(:other_idea) { nil }
      let(:filters) { { projects: [project.id], phase: phase.id, transitive: false, survey_responses: true } }

      example 'Ask about the listed survey responses', document: false do
        do_request

        assert_status 201
        asked = Analysis::Question.find(response_data[:id])
        expect(asked.inputs_ids).to eq [old_idea.id]
        expect(asked.analysis).to have_attributes(phase:, main_custom_field: nil)
      end
    end

    example 'Answer with the inputs it cites, once the job has run', document: false do
      llm = instance_double(Analysis::LLM::GPT54, usable_context_window: 900_000, chat: 'Parking [2], and more [9].')
      allow(Analysis::LLM::GPT54).to receive(:new).and_return(llm)
      do_request
      asked = Analysis::Question.find(response_data[:id])
      Analysis::CitedQuestionJob.perform_now(asked, phase, 'en')

      asked.reload
      expect(asked.background_task.state).to eq 'succeeded'
      expect(asked.answer).to eq "Parking [#{old_idea.id}], and more."
    end

    context 'when the user does not manage the project' do
      let(:user) { create(:project_moderator) }

      example_request '[error] Ask about inputs of a project the user does not manage', document: false do
        assert_status 401
        expect(Analysis::Question.count).to eq 0
      end
    end

    context 'when AI questions are off' do
      before { SettingsService.new.deactivate_feature!('ask_a_question') }

      example_request '[error] Ask a question without AI questions', document: false do
        assert_status 401
      end
    end
  end

  context 'with earlier questions' do
    let(:analysis) { Analysis::MainAnalysisFinder.new(phase).find_or_create(moderator) }
    let!(:asked_here) do
      Analysis::Question.create!(
        background_task: Analysis::QAndATask.new(analysis:, state: 'succeeded', started_at: 1.minute.ago, ended_at: Time.now),
        question: 'What about parking?',
        answer: "Parking [#{new_idea.id}]",
        q_and_a_method: 'cited_llm',
        insight_attributes: { analysis:, filters: {}, inputs_ids: [new_idea.id], custom_field_ids: {} }
      )
    end
    let!(:asked_in_ai_analysis) do
      create(:analysis_question, created_at: 1.hour.ago, insight_attributes: { analysis:, filters: {} }, background_task: create(:q_and_a_task, analysis:))
    end
    let!(:other_phase_question) { create(:analysis_question) }

    get 'web_api/v1/phases/:phase_id/questions' do
      example_request 'List the earlier questions of the phase, the oldest first' do
        assert_status 200
        expect(response_data.pluck(:id)).to eq [asked_in_ai_analysis.id, asked_here.id]
        expect(response_data.last[:attributes]).to include(
          question: 'What about parking?',
          answer: "Parking [#{new_idea.id}]",
          status: 'succeeded',
          inputs_count: 1,
          capped: false
        )
      end

      context 'when the user does not manage the project' do
        let(:user) { create(:project_moderator) }

        example_request '[error] List the questions of a project the user does not manage', document: false do
          assert_status 401
        end
      end
    end

    get 'web_api/v1/phases/:phase_id/questions/:id' do
      let(:id) { asked_here.id }

      example_request 'Get a question, to poll for its answer' do
        assert_status 200
        expect(response_data[:attributes]).to include(status: 'succeeded', answer: "Parking [#{new_idea.id}]")
      end

      context 'for a question of another analysis' do
        let(:id) { other_phase_question.id }

        example_request '[error] Get a question of another phase', document: false do
          assert_status 404
        end
      end
    end
  end
end
