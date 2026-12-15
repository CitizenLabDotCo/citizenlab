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

  # The questions and summaries of the AI analysis screens are moved into
  # read-only chats of the phase the first time its chats are listed.
  get 'web_api/v1/phases/:phase_id/chats' do
    let!(:own_chat) { create(:analysis_chat, phase:, user: moderator, name: 'Mine', updated_at: 1.hour.ago) }
    let!(:old_question) do
      create(
        :analysis_question,
        question: 'What about parking?',
        answer: 'Parking is a worry [x].',
        q_and_a_method: 'one_pass_llm',
        background_task: create(:q_and_a_task, analysis:, state: 'succeeded', ended_at: 2.months.ago),
        insight_attributes: { analysis:, filters: {}, created_at: 2.months.ago }
      )
    end
    let!(:old_summary) do
      create(
        :summary,
        summary: 'People ask for trees [x].',
        generated_at: Time.zone.parse('2026-10-01 09:00'),
        background_task: create(:summarization_task, analysis:, state: 'succeeded', ended_at: 1.month.ago),
        insight_attributes: { analysis:, filters: { 'search' => 'tree' }, inputs_ids: [create(:idea, project:).id], created_at: 1.month.ago }
      )
    end

    before { ask(own_chat, 'Mine', created_at: 1.hour.ago) }

    example 'List the phase\'s moved chats with the user\'s own' do
      expect { do_request }.to change(Analysis::Chat.moved, :count).from(0).to(2)

      assert_status 200
      question_chat = Analysis::Chat.find_by!(moved_from_insight: old_question.insight)
      summary_chat = Analysis::Chat.find_by!(moved_from_insight: old_summary.insight)
      expect(response_data.pluck(:id)).to eq [own_chat.id, summary_chat.id, question_chat.id]

      expect(response_data[0][:attributes]).to include(moved_from_analysis: false, moved_summary: nil)
      expect(response_data[2][:attributes]).to include(name: 'What about parking?', moved_from_analysis: true, moved_summary: nil)
      expect(response_data[1][:attributes]).to include(name: 'Summary', moved_from_analysis: true)
      expect(response_data[1][:attributes][:moved_summary]).to include(
        summary: 'People ask for trees [x].', inputs_count: 1, filters: { search: 'tree' }
      )
      expect(Time.zone.parse(response_data[1].dig(:attributes, :moved_summary, :generated_at))).to eq Time.zone.parse('2026-10-01 09:00')
    end

    example 'Move nothing the second time', document: false do
      do_request
      expect { do_request }.not_to change(Analysis::Chat, :count)

      assert_status 200
      expect(response_data.size).to eq 3
    end

    example 'Move nothing twice when another request moved the insights first', document: false do
      do_request
      allow_any_instance_of(Analysis::MoveInsightsToChatsService).to receive(:movable)
        .and_return(Analysis::Insight.where(id: [old_question.insight.id, old_summary.insight.id]))

      expect { do_request }.not_to change(Analysis::Chat, :count)
      assert_status 200
      expect(response_data.size).to eq 3
    end

    example 'List the chats when moving fails', document: false do
      allow_any_instance_of(Analysis::MoveInsightsToChatsService).to receive(:move!).and_raise(ActiveRecord::StatementInvalid)
      expect(ErrorReporter).to receive(:report).with(an_instance_of(ActiveRecord::StatementInvalid), extra: { phase_id: phase.id })

      do_request

      assert_status 200
      expect(response_data.pluck(:id)).to eq [own_chat.id]
    end

    example 'Keep listing the user\'s own chats when there are many moved chats', document: false do
      stub_const('Analysis::WebApi::V1::ChatsController::MAX_LISTED', 2)
      newer_summary = create(
        :summary,
        summary: 'Newer [x].',
        background_task: create(:summarization_task, analysis:, state: 'succeeded', ended_at: 1.minute.ago),
        insight_attributes: { analysis:, filters: {}, created_at: 1.minute.ago }
      )

      do_request

      assert_status 200
      newer_chat = Analysis::Chat.find_by!(moved_from_insight: newer_summary.insight)
      summary_chat = Analysis::Chat.find_by!(moved_from_insight: old_summary.insight)
      expect(response_data.pluck(:id)).to eq [newer_chat.id, own_chat.id, summary_chat.id]
    end

    context 'for another manager of the project' do
      let(:user) { create(:project_moderator, projects: [project]) }

      example 'List the moved chats, without the chats of others', document: false do
        do_request

        assert_status 200
        expect(response_data.pluck(:id)).to match_array Analysis::Chat.moved.ids
        expect(response_data.size).to eq 2
      end
    end

    context 'for a manager of another project' do
      let(:user) { create(:project_moderator) }

      example '[error] List the moved chats of a project the user does not manage', document: false do
        expect { do_request }.not_to change(Analysis::Chat, :count)
        assert_status 401
      end
    end

    context 'for a resident' do
      let(:user) { create(:user) }

      example '[error] List the moved chats as a resident', document: false do
        expect { do_request }.not_to change(Analysis::Chat, :count)
        assert_status 401
      end
    end
  end
end
