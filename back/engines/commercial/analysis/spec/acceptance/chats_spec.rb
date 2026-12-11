# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Chats' do
  explanation 'A manager\'s own chats with AI about the inputs of the phases they manage. A deleted chat can be ' \
              'restored for an hour; then it is destroyed with its questions.'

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
      ask(create(:analysis_chat, phase:, user: moderator, deleted_at: 1.minute.ago))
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

    before { ask(chat) }

    example 'Delete a chat' do
      freeze_time do
        expect { do_request }
          .to have_enqueued_job(Analysis::DeleteChatJob).with(chat.id, Time.current.to_i).at(1.hour.from_now)

        assert_status 200
        expect(Analysis::Chat.find_by(id: chat.id)).to be_nil
        expect(Analysis::Chat.with_deleted.find(chat.id).deleted_at).to eq Time.current
        expect(chat.questions.count).to eq 1
      end
    end

    context 'when the chat is someone else\'s' do
      let(:chat) { create(:analysis_chat, phase:, user: create(:admin)) }

      example_request '[error] Delete someone else\'s chat', document: false do
        assert_status 401
        expect(chat.reload.deleted_at).to be_nil
      end
    end
  end

  post 'web_api/v1/chats/:id/restore' do
    let(:chat) { create(:analysis_chat, phase:, user: moderator, deleted_at: 1.minute.ago) }
    let(:id) { chat.id }

    example_request 'Restore a deleted chat' do
      assert_status 200
      expect(response_data[:id]).to eq chat.id
      expect(chat.reload.deleted_at).to be_nil
    end

    context 'when the chat was not deleted' do
      let(:chat) { create(:analysis_chat, phase:, user: moderator) }

      example_request '[error] Restore a chat that was not deleted', document: false do
        assert_status 404
      end
    end

    context 'when the chat is someone else\'s' do
      let(:chat) { create(:analysis_chat, phase:, user: create(:admin), deleted_at: 1.minute.ago) }

      example_request '[error] Restore someone else\'s chat', document: false do
        assert_status 401
        expect(chat.reload.deleted_at).not_to be_nil
      end
    end
  end
end
