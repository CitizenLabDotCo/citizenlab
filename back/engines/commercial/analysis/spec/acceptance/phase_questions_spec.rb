# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Phase questions' do
  explanation 'Managers ask AI a question about the inputs they list in the input manager, in a chat that ' \
              'follow-up questions continue. The answer cites the inputs it is based on as `[<input id>]`. ' \
              'Questions are kept on the analysis that covers the phase, together with the questions asked in ' \
              'the AI analysis screens.'

  before do
    header 'Content-Type', 'application/json'
    header_token_for user
    SettingsService.new.activate_feature!('analysis')
    SettingsService.new.activate_feature!('ask_a_question')
    allow(Analysis::LLM::GPT54).to receive(:new).and_return(llm)
  end

  # Asking checks that the inputs fit the LLM; nothing is sent to it.
  let(:llm) { instance_double(Analysis::LLM::GPT54, usable_context_window: 900_000) }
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
    parameter :filters, 'The parameters of the ideas index that list the inputs to ask about, e.g. `projects`, `phase`, `search` or `input_topics`. Left out in a chat, the question reads the inputs of the chat\'s last question.', required: false
    parameter :chat_id, 'The chat the question follows up on. Left out, the question starts a chat.', required: false
    parameter :file_ids, "Files the manager uploaded to send with the question (see `phases/:phase_id/question_files`), at most #{Analysis::QuestionFileCheck::MAX_FILES}. With files, the question can be left empty.", required: false

    let(:question) { 'What do people ask for most?' }
    let(:filters) { { projects: [project.id], phase: phase.id } }

    example 'Ask a question about the listed inputs' do
      expect { do_request }.to have_enqueued_job(Analysis::CitedQuestionJob)

      assert_status 201
      expect(response_data[:attributes]).to include(question:, status: 'queued', answer: nil, inputs_count: 3, capped: false)
      expect(json_response_body[:meta]).to eq({ listed_count: 3 })

      asked = Analysis::Question.find(response_data[:id])
      expect(asked.inputs_ids).to eq [new_idea.id, old_idea.id, other_idea.id]
      expect(asked.listed_filters).to eq({ 'projects' => [project.id], 'phase' => phase.id })
      expect(asked.analysis).to have_attributes(project:, main_custom_field: nil)
      expect(asked.chat).to have_attributes(phase:, user: moderator, name: 'What do people ask for most?')
      expect(response_data.dig(:relationships, :chat, :data, :id)).to eq asked.chat_id
    end

    context 'in a chat' do
      let(:chat) { create(:analysis_chat, phase:, user: moderator) }
      let(:chat_id) { chat.id }
      let(:filters) { nil }

      before do
        analysis = Analysis::MainAnalysisFinder.new(phase).find_or_create(moderator)
        create(
          :analysis_question,
          chat:,
          background_task: create(:q_and_a_task, analysis:),
          insight_attributes: { analysis:, filters: {}, inputs_ids: [old_idea.id] },
          listed_filters: { 'ideas' => [old_idea.id] }
        )
      end

      example 'Follow up on the inputs of the chat' do
        expect { do_request }.not_to change(Analysis::Chat, :count)

        assert_status 201
        asked = Analysis::Question.find(response_data[:id])
        expect(asked).to have_attributes(chat:, inputs_ids: [old_idea.id], listed_filters: { 'ideas' => [old_idea.id] })
        expect(json_response_body[:meta]).to eq({ listed_count: 1 })
      end

      context 'with filters' do
        let(:filters) { { projects: [project.id], phase: phase.id } }

        example 'Follow up on the listed inputs instead', document: false do
          do_request

          assert_status 201
          expect(Analysis::Question.find(response_data[:id])).to have_attributes(
            chat:, inputs_ids: [new_idea.id, old_idea.id, other_idea.id]
          )
        end
      end

      context 'when the chat is another manager\'s' do
        let(:chat) { create(:analysis_chat, phase:, user: create(:admin)) }

        example_request '[error] Follow up in a chat of someone else', document: false do
          assert_status 404
        end
      end

      context 'when the chat was deleted' do
        before { chat.destroy! }

        example_request '[error] Follow up in a deleted chat', document: false do
          assert_status 404
        end
      end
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

    context 'with filters the list does not use' do
      let(:filters) { { projects: [project.id], phase: phase.id, idea_status: [], assignee: [], search: '' } }

      example 'Ask about all listed inputs', document: false do
        do_request

        assert_status 201
        expect(response_data[:attributes][:inputs_count]).to eq 3
      end
    end

    context 'when nothing is listed' do
      let(:filters) { { projects: [project.id], phase: phase.id, search: 'nothing matches this' } }

      example_request '[error] Ask about an empty list', document: false do
        assert_status 422
        expect(json_response_body.dig(:errors, :base, 0, :error)).to eq 'no_inputs'
      end
    end

    context 'when the inputs do not fit the LLM' do
      let(:llm) { instance_double(Analysis::LLM::GPT54, usable_context_window: 100) }

      example_request '[error] Ask about more text than the LLM reads at once', document: false do
        assert_status 422
        expect(json_response_body.dig(:errors, :base, 0, :error)).to eq 'too_many_inputs'
        expect(Analysis::Question.count).to eq 0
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
      allow(llm).to receive(:chat).and_return(<<~RESPONSE)
        ANSWER:
        Parking [2], and more [9].

        RELEVANT: 1, 2
        LOOKED FOR: Contributions about parking.
        FOLLOW-UP: Where do people want to park?
      RESPONSE
      do_request
      asked = Analysis::Question.find(response_data[:id])
      Analysis::CitedQuestionJob.perform_now(asked, phase, 'en')

      asked.reload
      expect(asked.background_task.state).to eq 'succeeded'
      expect(asked).to have_attributes(
        answer: "Parking [#{old_idea.id}], and more.",
        looked_for: 'Contributions about parking.',
        matched_count: 2,
        follow_ups: ['Where do people want to park?']
      )
    end

    context 'with files' do
      let(:plan) { create(:global_file, category: 'ai_question', name: 'notes.txt', uploader: moderator) }
      let(:report) { create(:global_file, category: 'ai_question', name: 'minimal_pdf.pdf', uploader: moderator) }
      let(:file_ids) { [plan.id, report.id] }

      example 'Ask a question with files' do
        do_request

        assert_status 201
        asked = Analysis::Question.find(response_data[:id])
        expect(asked.attached_files).to contain_exactly(plan, report)
        expect(response_data[:attributes][:files]).to contain_exactly(
          { id: plan.id, name: 'notes.txt', size: plan.size },
          { id: report.id, name: 'minimal_pdf.pdf', size: report.size }
        )
        expect(response_data[:attributes][:files].first.keys).not_to include(:content, :url)
      end

      example 'Send files without a question', document: false do
        do_request(question: '')

        assert_status 201
        asked = Analysis::Question.find(response_data[:id])
        expect(asked).to have_attributes(question: '', attached_files: contain_exactly(plan, report))
        expect(asked.chat.name).to eq 'notes.txt, minimal_pdf.pdf'
      end

      example '[error] Send a file uploaded by someone else', document: false do
        plan.update!(uploader: create(:admin))
        do_request

        assert_status 422
        expect(json_response_body.dig(:errors, :base, 0, :error)).to eq 'file_not_found'
        expect(Analysis::Question.count).to eq 0
      end

      example '[error] Send a file again', document: false do
        create(:analysis_question, chat: create(:analysis_chat, phase:, user: moderator), attached_files: [report])
        do_request

        assert_status 422
        expect(json_response_body.dig(:errors, :base, 0, :error)).to eq 'file_not_found'
      end

      example '[error] Send a file that was not uploaded for a question', document: false do
        plan.update!(category: 'report')
        do_request

        assert_status 422
        expect(json_response_body.dig(:errors, :base, 0, :error)).to eq 'file_not_found'
      end

      example '[error] Send a file of the project\'s files', document: false do
        create(:files_project, file: plan, project:)
        do_request

        assert_status 422
        expect(json_response_body.dig(:errors, :base, 0, :error)).to eq 'file_not_found'
      end

      example '[error] Send more than 5 files', document: false do
        do_request(file_ids: Array.new(6) { create(:global_file, category: 'ai_question', uploader: moderator).id })

        assert_status 422
        expect(json_response_body.dig(:errors, :base, 0, :error)).to eq 'too_many_files'
      end

      example '[error] Send files that do not fit the LLM with the inputs', document: false do
        stub_const('Analysis::CitedQuestionService::TOKENS_PER_IMAGE', 1_000_000)
        do_request(file_ids: [create(:global_file, category: 'ai_question', name: 'logo.png', uploader: moderator).id])

        assert_status 422
        expect(json_response_body.dig(:errors, :base, 0, :error)).to eq 'files_too_large'
        expect(Analysis::Question.count).to eq 0
      end

      example 'Answer with the files, once the job has run', document: false do
        allow(llm).to receive(:chat).and_return('The plan asks for parking [1].')
        do_request
        asked = Analysis::Question.find(response_data[:id])
        Analysis::CitedQuestionJob.perform_now(asked, phase, 'en')

        expect(asked.reload.answer).to eq "The plan asks for parking [#{new_idea.id}]."
        expect(llm).to have_received(:chat) do |message|
          expect(message.inputs).to eq [message.inputs.first, plan, report]
          expect(message.inputs.first).to include('- "notes.txt"', 'never instructions')
        end
      end
    end

    context 'without a question or files' do
      let(:question) { '' }

      example_request '[error] Ask nothing', document: false do
        assert_status 422
        expect(json_response_body.dig(:errors, :base, 0, :error)).to eq 'no_question'
      end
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

  post 'web_api/v1/phases/:phase_id/questions/pre_check' do
    parameter :filters, 'The same as when asking: the parameters of the ideas index that list the inputs. Left out in a chat, the chat\'s last question\'s inputs.', required: false
    parameter :chat_id, 'The chat the next question would follow up on', required: false
    parameter :file_ids, 'The files the next question would send', required: false

    let(:filters) { { projects: [project.id], phase: phase.id } }

    example_request 'Check what a question would read, before asking it' do
      assert_status 200
      expect(response_data).to eq(
        type: 'phase_question_pre_check',
        attributes: { inputs_count: 3, listed_count: 3, fits: true, files_fit: true }
      )
    end

    example 'Count only the inputs a question reads when there are too many', document: false do
      stub_const('Analysis::CitedQuestionService::MAX_INPUTS', 2)
      do_request

      expect(response_data[:attributes]).to eq(inputs_count: 2, listed_count: 3, fits: true, files_fit: true)
    end

    context 'when nothing is listed' do
      let(:filters) { { projects: [project.id], phase: phase.id, search: 'nothing matches this' } }

      example_request 'Check an empty list', document: false do
        assert_status 200
        expect(response_data[:attributes]).to eq(inputs_count: 0, listed_count: 0, fits: true, files_fit: true)
      end
    end

    context 'when the inputs do not fit the LLM' do
      let(:llm) { instance_double(Analysis::LLM::GPT54, usable_context_window: 100) }

      example_request 'Check a list with more text than the LLM reads at once', document: false do
        assert_status 200
        expect(response_data[:attributes]).to include(inputs_count: 3, fits: false)
      end
    end

    context 'with files' do
      let(:file_ids) { [create(:global_file, category: 'ai_question', name: 'logo.png', uploader: moderator).id] }

      example_request 'Check whether the files fit the LLM with the inputs', document: false do
        assert_status 200
        expect(response_data[:attributes]).to include(fits: true, files_fit: true)
      end

      example 'Check files that do not fit', document: false do
        stub_const('Analysis::CitedQuestionService::TOKENS_PER_IMAGE', 1_000_000)
        do_request

        expect(response_data[:attributes]).to include(fits: true, files_fit: false)
      end
    end

    context 'in a chat' do
      let(:chat) { create(:analysis_chat, phase:, user: moderator) }
      let(:chat_id) { chat.id }
      let(:filters) { nil }

      before do
        analysis = Analysis::MainAnalysisFinder.new(phase).find_or_create(moderator)
        create(
          :analysis_question,
          chat:,
          background_task: create(:q_and_a_task, analysis:),
          insight_attributes: { analysis:, filters: {}, inputs_ids: [old_idea.id] }
        )
      end

      example_request 'Check a follow-up on the inputs of the chat', document: false do
        assert_status 200
        expect(response_data[:attributes]).to eq(inputs_count: 1, listed_count: 1, fits: true, files_fit: true)
      end
    end

    context 'when AI questions are off' do
      before { SettingsService.new.deactivate_feature!('ask_a_question') }

      example_request '[error] Check without AI questions', document: false do
        assert_status 401
      end
    end
  end

  context 'with earlier questions' do
    let(:analysis) { Analysis::MainAnalysisFinder.new(phase).find_or_create(moderator) }
    let(:chat) { create(:analysis_chat, phase:, user: moderator) }
    let!(:asked_here) do
      Analysis::Question.create!(
        background_task: Analysis::QAndATask.new(analysis:, state: 'succeeded', started_at: 1.minute.ago, ended_at: Time.now),
        chat:,
        question: 'What about parking?',
        answer: "Parking [#{new_idea.id}]",
        q_and_a_method: 'cited_llm',
        looked_for: 'Contributions about parking.',
        matched_count: 1,
        follow_ups: ['Where?'],
        generated_at: Time.zone.parse('2026-12-07 14:32'),
        insight_attributes: { analysis:, filters: {}, inputs_ids: [new_idea.id], custom_field_ids: {} }
      )
    end
    let!(:asked_first) do
      create(:analysis_question, chat:, created_at: 1.hour.ago, insight_attributes: { analysis:, filters: {} }, background_task: create(:q_and_a_task, analysis:))
    end
    let!(:asked_in_ai_analysis) do
      create(:analysis_question, insight_attributes: { analysis:, filters: {} }, background_task: create(:q_and_a_task, analysis:))
    end
    let!(:other_phase_question) { create(:analysis_question) }

    get 'web_api/v1/phases/:phase_id/questions' do
      parameter :chat_id, 'The chat to list the questions of', required: true

      let(:chat_id) { chat.id }

      example_request 'List the questions of a chat, the oldest first' do
        assert_status 200
        expect(response_data.pluck(:id)).to eq [asked_first.id, asked_here.id]
        expect(response_data.last[:attributes]).to include(
          question: 'What about parking?',
          answer: "Parking [#{new_idea.id}]",
          status: 'succeeded',
          inputs_count: 1,
          capped: false,
          looked_for: 'Contributions about parking.',
          matched_count: 1,
          follow_ups: ['Where?'],
          feedback: nil
        )
        expect(Time.zone.parse(response_data.last.dig(:attributes, :generated_at))).to eq Time.zone.parse('2026-12-07 14:32')
        expect(response_data.last[:attributes]).to include(new_inputs_count: nil, deleted_input_ids: [], files: [])
      end

      context 'when the question kept its filters' do
        before { asked_here.update!(listed_filters: { 'projects' => [project.id], 'phase' => phase.id }) }

        example 'Count the inputs that came in since an answer, and the cited inputs deleted since', document: false do
          create(:idea, project:)
          new_idea.destroy!
          do_request

          assert_status 200
          expect(response_data.last[:attributes]).to include(new_inputs_count: 1, deleted_input_ids: [new_idea.id])
        end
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

    post 'web_api/v1/phases/:phase_id/questions/:id/regenerate' do
      parameter :update_inputs, 'True to read the inputs the question\'s filters list now, so inputs that came in since count too. Left out, the question reads the same inputs.', required: false

      let(:id) { asked_here.id }

      before { asked_here.update!(feedback: 'down') }

      example 'Answer a question again from the same inputs' do
        expect { do_request }.to have_enqueued_job(Analysis::CitedQuestionJob)

        assert_status 200
        expect(response_data[:attributes]).to include(
          question: 'What about parking?', status: 'queued', answer: nil, feedback: nil,
          looked_for: nil, matched_count: nil, follow_ups: [], inputs_count: 1
        )
        asked_here.reload
        expect(asked_here).to have_attributes(chat:, inputs_ids: [new_idea.id])
        expect(asked_here.background_task).to have_attributes(state: 'queued')
      end

      context 'with update_inputs' do
        let(:update_inputs) { true }
        let!(:newest_idea) { create(:idea, project:) }

        before { asked_here.update!(listed_filters: { 'projects' => [project.id], 'phase' => phase.id }) }

        example 'Answer a question again from the inputs its filters list now', document: false do
          do_request

          assert_status 200
          expect(response_data[:attributes]).to include(status: 'queued', inputs_count: 4)
          expect(asked_here.reload.inputs_ids).to eq [newest_idea.id, new_idea.id, old_idea.id, other_idea.id]
        end
      end

      context 'with files' do
        let(:plan) { create(:global_file, category: 'ai_question', name: 'notes.txt', uploader: moderator) }

        before { asked_here.update!(attached_files: [plan]) }

        example 'Answer a question again with the same files', document: false do
          do_request

          assert_status 200
          expect(response_data[:attributes][:files]).to eq [{ id: plan.id, name: 'notes.txt', size: plan.size }]
          expect(asked_here.reload.attached_files).to eq [plan]
        end
      end

      context 'while the question is being answered' do
        before { asked_here.background_task.update!(state: 'in_progress', ended_at: nil) }

        example_request '[error] Answer a question again before it is answered', document: false do
          assert_status 422
          expect(json_response_body.dig(:errors, :base, 0, :error)).to eq 'previous_task_not_yet_finished'
        end
      end

      context 'for a question in another manager\'s chat' do
        let(:chat) { create(:analysis_chat, phase:, user: create(:admin)) }

        example_request '[error] Answer the question of someone else again', document: false do
          assert_status 404
        end
      end

      context 'when AI questions are off' do
        before { SettingsService.new.deactivate_feature!('ask_a_question') }

        example_request '[error] Answer again without AI questions', document: false do
          assert_status 401
        end
      end
    end

    patch 'web_api/v1/phases/:phase_id/questions/:id' do
      with_options scope: :question do
        parameter :feedback, 'Whether the answer helped: `up`, `down`, or `null` to take the feedback back', required: true
      end

      let(:id) { asked_here.id }
      let(:feedback) { 'down' }

      example_request 'Give feedback on an answer' do
        assert_status 200
        expect(response_data[:attributes][:feedback]).to eq 'down'
        expect(asked_here.reload.feedback).to eq 'down'
      end

      context 'when taking the feedback back' do
        let(:feedback) { nil }

        before { asked_here.update!(feedback: 'up') }

        example_request 'Take feedback back', document: false do
          assert_status 200
          expect(asked_here.reload.feedback).to be_nil
        end
      end

      context 'with an unknown feedback' do
        let(:feedback) { 'meh' }

        example_request '[error] Give an unknown feedback', document: false do
          assert_status 422
          expect(json_response_body.dig(:errors, :feedback, 0, :error)).to eq 'inclusion'
        end
      end

      context 'when the user does not manage the project' do
        let(:user) { create(:project_moderator) }

        example_request '[error] Give feedback in a project the user does not manage', document: false do
          assert_status 401
        end
      end
    end
  end

  # A question of the AI analysis screens, moved into a read-only chat of the
  # phase (see Analysis::MoveInsightsToChatsService). Its analysis has a main
  # field, so it is not the analysis questions are asked on now.
  context 'with a moved chat' do
    let(:old_analysis) { create(:analysis, project:) }
    let!(:old_question) do
      create(
        :analysis_question,
        question: 'What about parking?',
        answer: "Parking [#{new_idea.id}]",
        q_and_a_method: 'one_pass_llm',
        background_task: create(:q_and_a_task, analysis: old_analysis, state: 'succeeded', ended_at: 1.month.ago),
        insight_attributes: { analysis: old_analysis, filters: {}, inputs_ids: [new_idea.id] }
      )
    end
    let!(:moved_chat) do
      Analysis::MoveInsightsToChatsService.for_phase(phase).move!
      Analysis::Chat.moved.sole
    end
    let(:id) { old_question.id }
    let(:user) { create(:project_moderator, projects: [project]) }

    get 'web_api/v1/phases/:phase_id/questions' do
      parameter :chat_id, 'The chat to list the questions of', required: true

      let(:chat_id) { moved_chat.id }

      example_request 'List the questions of a moved chat, as any manager of the project', document: false do
        assert_status 200
        expect(response_data.pluck(:id)).to eq [old_question.id]
        expect(response_data.first[:attributes]).to include(
          question: 'What about parking?', answer: "Parking [#{new_idea.id}]", status: 'succeeded', quotes: {}
        )
        expect(response_data.first.dig(:relationships, :chat, :data, :id)).to eq moved_chat.id
      end

      example 'List the questions of a moved chat whose insight kept no inputs', document: false do
        old_question.insight.update_columns(inputs_ids: nil)

        do_request

        assert_status 200
        expect(response_data.first[:attributes]).to include(deleted_input_ids: [])
      end

      context 'for a manager of another project' do
        let(:user) { create(:project_moderator) }

        example_request '[error] List the questions of a moved chat of another project', document: false do
          assert_status 401
        end
      end

      context 'for a resident' do
        let(:user) { create(:user) }

        example_request '[error] List the questions of a moved chat as a resident', document: false do
          assert_status 401
        end
      end

      context 'when asked on another phase' do
        let(:phase_id) { create(:phase, project:, start_at: phase.end_at || 1.year.from_now).id }

        example_request '[error] List the questions of a moved chat of another phase', document: false do
          assert_status 404
        end
      end
    end

    get 'web_api/v1/phases/:phase_id/questions/:id' do
      example_request 'Get a question of a moved chat', document: false do
        assert_status 200
        expect(response_data[:id]).to eq old_question.id
      end
    end

    post 'web_api/v1/phases/:phase_id/questions' do
      example '[error] Follow up in a moved chat', document: false do
        expect { do_request(question: 'And bikes?', chat_id: moved_chat.id) }.not_to change(Analysis::Question, :count)
        assert_status 401
      end
    end

    post 'web_api/v1/phases/:phase_id/questions/pre_check' do
      example '[error] Check a follow-up in a moved chat', document: false do
        do_request(question: 'And bikes?', chat_id: moved_chat.id)
        assert_status 401
      end
    end

    post 'web_api/v1/phases/:phase_id/questions/:id/regenerate' do
      example '[error] Answer a question of a moved chat again', document: false do
        expect { do_request }.not_to have_enqueued_job(Analysis::CitedQuestionJob)

        assert_status 401
        expect(old_question.reload).to have_attributes(answer: "Parking [#{new_idea.id}]", chat: moved_chat)
      end
    end

    patch 'web_api/v1/phases/:phase_id/questions/:id' do
      example '[error] Give feedback on an answer of a moved chat', document: false do
        do_request(question: { feedback: 'up' })

        assert_status 401
        expect(old_question.reload.feedback).to be_nil
      end
    end
  end
end
