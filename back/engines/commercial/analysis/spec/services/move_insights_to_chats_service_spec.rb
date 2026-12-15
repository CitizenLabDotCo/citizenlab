# frozen_string_literal: true

require 'rails_helper'

describe Analysis::MoveInsightsToChatsService do
  subject(:service) { described_class.new }

  let(:project) { create(:project) }
  let!(:january) { create(:phase, project:, start_at: Date.new(2026, 1, 1), end_at: Date.new(2026, 1, 31)) }
  let!(:survey) { create(:native_survey_phase, project:, start_at: Date.new(2026, 2, 1), end_at: Date.new(2026, 2, 28)) }
  let!(:april) { create(:phase, project:, start_at: Date.new(2026, 4, 1), end_at: Date.new(2026, 4, 30)) }
  let(:analysis) { create(:analysis, project:) }

  def old_question(analysis, created_at: Time.zone.parse('2026-01-15 10:00'), answer: 'Mostly trees [x].', chat: nil)
    create(
      :analysis_question,
      question: "What do people\n want?",
      answer:,
      q_and_a_method: 'one_pass_llm',
      chat:,
      created_at:,
      background_task: create(:q_and_a_task, analysis:, state: 'succeeded', ended_at: Time.now),
      insight_attributes: { analysis:, filters: {}, created_at: }
    )
  end

  def old_summary(analysis, created_at: Time.zone.parse('2026-01-15 10:00'), summary: 'People want trees [x].')
    create(
      :summary,
      summary:,
      background_task: create(:summarization_task, analysis:, state: 'succeeded', ended_at: Time.now),
      insight_attributes: { analysis:, filters: {}, created_at: }
    )
  end

  describe '#move!' do
    it 'moves a question into a chat of its phase, named after it and dated as it' do
      question = old_question(analysis)

      expect(service.move!).to eq({ questions: 1, summaries: 0, no_phase: [] })

      chat = Analysis::Chat.sole
      expect(chat).to have_attributes(
        phase: january, user: nil, name: 'What do people want?', moved_from_insight: question.insight,
        created_at: question.insight.created_at, updated_at: question.insight.created_at
      )
      expect(chat).to be_moved
      expect(question.reload).to have_attributes(chat:, answer: 'Mostly trees [x].', updated_at: question.updated_at)
    end

    it 'moves a summary into a chat without questions' do
      summary = old_summary(analysis)

      expect(service.move!).to eq({ questions: 0, summaries: 1, no_phase: [] })
      expect(Analysis::Chat.sole).to have_attributes(phase: january, name: 'Summary', moved_from_insight: summary.insight)
      expect(Analysis::Chat.sole.questions).to be_empty
    end

    it 'moves nothing again' do
      old_question(analysis)
      old_summary(analysis)
      service.move!

      expect { expect(service.move!).to eq({ questions: 0, summaries: 0, no_phase: [] }) }
        .not_to change(Analysis::Chat, :count)
    end

    # As when two requests list the phase's chats at once: both found the
    # question not moved, and the other one moved it first.
    it 'carries on when another run moved an insight first' do
      question = old_question(analysis)
      old_summary(analysis)
      described_class.new.move!(execute: true)
      Analysis::Chat.where(name: 'Summary').destroy_all
      moved_chat = question.reload.chat
      racing = described_class.new
      allow(racing).to receive(:movable).and_return(Analysis::Insight.where(analysis:))

      expect(racing.move!).to eq({ questions: 0, summaries: 1, no_phase: [] })
      expect(Analysis::Chat.where(moved_from_insight: question.insight).sole).to eq moved_chat
      expect(question.reload.chat).to eq moved_chat
    end

    it 'writes nothing in a dry run, and yields what it would move' do
      question = old_question(analysis)

      expect { |block| service.move!(execute: false, &block) }.to yield_with_args(question.insight, january)
      expect(Analysis::Chat.count).to eq 0
      expect(question.reload.chat).to be_nil
    end

    context 'for a project analysis' do
      using RSpec::Parameterized::TableSyntax

      where(:created_on, :phase_name) do
        '2026-01-15' | :january # during January
        '2026-03-10' | :january # after January, before April
        '2026-05-10' | :april   # after April
        '2025-12-01' | :january # before every phase
      end

      with_them do
        it 'moves to the ideation or voting phase that ran then, else the last that started, else the first' do
          old_question(analysis, created_at: Time.zone.parse("#{created_on} 10:00"))
          service.move!

          expect(Analysis::Chat.sole.phase).to eq send(phase_name)
        end
      end
    end

    it 'moves the insights of a survey analysis to its phase, also those of one survey question' do
      phase_analysis = create(:survey_analysis, phase: survey, main_custom_field: nil,
        additional_custom_fields: [create(:custom_field, :for_custom_form)])
      question_analysis = create(:survey_analysis, phase: survey)
      old_summary(phase_analysis, created_at: Time.zone.parse('2026-06-01'))
      old_question(question_analysis, created_at: Time.zone.parse('2026-06-01'))

      expect(service.move!).to include(questions: 1, summaries: 1)
      expect(Analysis::Chat.pluck(:phase_id)).to eq [survey.id, survey.id]
    end

    it 'leaves out an insight no phase fits' do
      insight = old_question(analysis).insight
      project.phases.where(participation_method: 'ideation').find_each { |phase| phase.update_column(:participation_method, 'information') }

      expect(service.move!).to eq({ questions: 0, summaries: 0, no_phase: [insight.id] })
      expect(Analysis::Chat.count).to eq 0
    end

    it 'leaves out questions without an answer, summaries without a text and questions asked in Ask AI, also without their chat' do
      unanswered = old_question(analysis, answer: nil)
      empty_summary = old_summary(analysis, summary: nil)
      old_question(analysis, chat: create(:analysis_chat, phase: january))
      old_question(analysis).update_columns(q_and_a_method: 'cited_llm')

      expect(service.move!).to eq({ questions: 0, summaries: 0, no_phase: [] })
      expect(service.unanswered).to contain_exactly(unanswered.insight, empty_summary.insight)
    end
  end

  describe '#move! with unfinished or blank insights' do
    it 'leaves out answers still being written or failed, and blank questions and summaries' do
      running = old_question(analysis, answer: 'Mostly')
      running.background_task.update_columns(state: 'in_progress', ended_at: nil)
      old_question(analysis).update_columns(question: "  \n ")
      old_question(analysis, answer: '  ')
      old_summary(analysis, summary: '').background_task.update_columns(state: 'failed')
      old_summary(analysis, summary: ' ')

      expect(service.move!).to eq({ questions: 0, summaries: 0, no_phase: [] })
      expect(Analysis::Chat.count).to eq 0
    end
  end

  describe '.for_phase' do
    it 'moves only the insights of the analyses of the phase' do
      survey_analysis = create(:survey_analysis, phase: survey)
      old_question(analysis)
      old_question(survey_analysis)
      old_question(create(:analysis))

      expect(described_class.for_phase(january).move!).to include(questions: 1)
      expect(Analysis::Chat.sole.phase).to eq january

      expect(described_class.for_phase(survey).move!).to include(questions: 1)
      expect(Analysis::Chat.where(phase: survey).count).to eq 1
    end
  end
end
