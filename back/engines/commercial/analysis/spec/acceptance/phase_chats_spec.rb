# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Phase chats' do
  explanation 'A manager\'s chats with AI about the inputs of a phase, named after their first question until renamed.'

  before do
    header 'Content-Type', 'application/json'
    header_token_for user
    SettingsService.new.activate_feature!('analysis')
    SettingsService.new.activate_feature!('ask_a_question')
  end

  let(:project) { create(:single_phase_ideation_project) }
  let(:phase) { project.phases.first }
  let(:phase_id) { phase.id }
  let(:moderator) { create(:project_moderator, projects: [project]) }
  let(:user) { moderator }
  let(:analysis) { Analysis::MainAnalysisFinder.new(phase).find_or_create(moderator) }

  def ask(chat, question, created_at:)
    create(
      :analysis_question,
      chat:,
      question:,
      created_at:,
      background_task: create(:q_and_a_task, analysis:),
      insight_attributes: { analysis:, filters: {} }
    )
  end

  get 'web_api/v1/phases/:phase_id/chats' do
    let!(:older_chat) { create(:analysis_chat, phase:, user: moderator, updated_at: 2.days.ago) }
    let!(:latest_chat) { create(:analysis_chat, phase:, user: moderator, name: 'Trees', updated_at: 1.hour.ago) }

    before do
      ask(older_chat, 'Who took part?', created_at: 2.days.ago)
      ask(latest_chat, 'What about trees?', created_at: 2.hours.ago)
      ask(latest_chat, 'And benches?', created_at: 1.hour.ago)
      ask(create(:analysis_chat, phase:, user: create(:admin)), 'Not mine', created_at: 1.hour.ago)
      ask(create(:analysis_chat, user: moderator), 'Another phase', created_at: 1.hour.ago)
      create(:analysis_chat, phase:, user: moderator)
      ask(create(:analysis_chat, phase:, user: moderator, deleted_at: 1.minute.ago), 'Deleted', created_at: 1.hour.ago)
    end

    example_request 'List the user\'s chats, the latest first' do
      assert_status 200
      expect(response_data.pluck(:id)).to eq [latest_chat.id, older_chat.id]
      expect(response_data.first[:attributes]).to include(
        name: 'Trees',
        phase_title_multiloc: phase.title_multiloc.symbolize_keys,
        project_title_multiloc: project.title_multiloc.symbolize_keys,
        participation_method: 'ideation'
      )
      expect(response_data.first.dig(:relationships, :phase, :data, :id)).to eq phase.id
    end

    context 'when the user does not manage the project' do
      let(:user) { create(:project_moderator) }

      example_request '[error] List the chats of a project the user does not manage', document: false do
        assert_status 401
      end
    end
  end
end
