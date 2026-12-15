# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Chats' do
  explanation 'A manager\'s own chats with AI about the inputs of the phases they manage. Deleting a chat destroys ' \
              'it with its questions.'

  before do
    header 'Content-Type', 'application/json'
    header_token_for user
    SettingsService.new.activate_feature!('analysis')
    SettingsService.new.activate_feature!('ask_a_question')
  end

  let(:project) { create(:single_phase_ideation_project) }
  let(:phase) { project.phases.first }
  let(:moderator) { create(:project_moderator, projects: [project]) }
  let(:user) { moderator }

  def ask(chat)
    analysis = Analysis::MainAnalysisFinder.new(chat.phase).find_or_create(moderator)
    create(
      :analysis_question,
      chat:,
      background_task: create(:q_and_a_task, analysis:),
      insight_attributes: { analysis:, filters: {} }
    )
  end

  get 'web_api/v1/chats' do
    let(:other_project) { create(:single_phase_ideation_project) }
    let(:moderator) { create(:project_moderator, projects: [project, other_project]) }
    let!(:chat) { create(:analysis_chat, phase:, user: moderator, updated_at: 2.days.ago) }
    let!(:other_phase_chat) { create(:analysis_chat, phase: other_project.phases.first, user: moderator, updated_at: 1.day.ago) }

    before do
      [chat, other_phase_chat].each { |listed| ask(listed) }
      ask(create(:analysis_chat, phase:, user: create(:admin)))
      ask(create(:analysis_chat, user: moderator))
      create(:analysis_chat, phase:, user: moderator)
    end

    example_request 'List the user\'s chats in the phases they manage, the latest first' do
      assert_status 200
      expect(response_data.pluck(:id)).to eq [other_phase_chat.id, chat.id]
      expect(response_data.first[:attributes][:project_title_multiloc]).to eq other_project.title_multiloc.symbolize_keys
    end

    context 'when AI questions are off' do
      before { SettingsService.new.deactivate_feature!('ask_a_question') }

      example_request 'List no chats', document: false do
        assert_status 200
        expect(response_data).to be_empty
      end
    end

    context 'with a moved chat of a phase the user manages' do
      before { create(:analysis_chat, phase:, user: nil, moved_from_insight: create(:analysis_question).insight) }

      example_request 'List only the user\'s own chats', document: false do
        assert_status 200
        expect(response_data.pluck(:id)).to eq [other_phase_chat.id, chat.id]
      end
    end
  end

  patch 'web_api/v1/chats/:id' do
    with_options scope: :chat do
      parameter :name, 'The name of the chat', required: true
    end

    let(:chat) { create(:analysis_chat, phase:, user: moderator) }
    let(:id) { chat.id }
    let(:name) { 'Trees and benches' }

    example_request 'Rename a chat' do
      assert_status 200
      expect(response_data[:attributes][:name]).to eq 'Trees and benches'
      expect(chat.reload.name).to eq 'Trees and benches'
    end

    example '[error] Rename a chat to nothing', document: false do
      do_request(chat: { name: ' ' })

      assert_status 422
      expect(json_response_body.dig(:errors, :name, 0, :error)).to eq 'blank'
    end

    context 'when the chat is someone else\'s' do
      let(:chat) { create(:analysis_chat, phase:, user: create(:admin)) }

      example_request '[error] Rename someone else\'s chat', document: false do
        assert_status 401
        expect(chat.reload.name).not_to eq 'Trees and benches'
      end
    end

    context 'when the chat was moved from the AI analysis screens' do
      let(:chat) { create(:analysis_chat, phase:, user: nil, moved_from_insight: create(:analysis_question).insight) }

      example_request '[error] Rename a moved chat', document: false do
        assert_status 401
        expect(chat.reload.name).not_to eq 'Trees and benches'
      end
    end

    context 'when the user no longer manages the project' do
      let(:user) { create(:project_moderator) }
      let(:chat) { create(:analysis_chat, phase:, user:) }

      example_request '[error] Rename a chat of a project the user does not manage', document: false do
        assert_status 401
      end
    end
  end

  delete 'web_api/v1/chats/:id' do
    let(:chat) { create(:analysis_chat, phase:, user: moderator) }
    let(:id) { chat.id }
    let(:file) { create(:global_file, uploader: chat.user) }

    before { ask(chat).update!(attached_files: [file]) }

    example 'Delete a chat' do
      expect { do_request }
        .to change(Analysis::Chat, :count).by(-1)
        .and change(Analysis::Question, :count).by(-1)
        .and not_have_enqueued_job

      assert_status 200
      expect(Analysis::Chat.find_by(id: chat.id)).to be_nil
      expect(Files::File.exists?(file.id)).to be false
    end

    context 'when the chat is someone else\'s' do
      let(:chat) { create(:analysis_chat, phase:, user: create(:admin)) }

      example_request '[error] Delete someone else\'s chat', document: false do
        assert_status 401
        expect(Analysis::Chat.find_by(id: chat.id)).to be_present
      end
    end
  end

  delete 'web_api/v1/chats/:id' do
    let(:question) { create(:analysis_question) }
    let!(:chat) { create(:analysis_chat, phase:, user: nil, moved_from_insight: question.insight, questions: [question]) }
    let(:id) { chat.id }

    example '[error] Delete a moved chat', document: false do
      expect { do_request }.not_to change(Analysis::Chat, :count)

      assert_status 401
      expect(question.reload.chat).to eq chat
    end
  end
end
