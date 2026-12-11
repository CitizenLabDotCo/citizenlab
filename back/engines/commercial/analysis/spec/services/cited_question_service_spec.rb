# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Analysis::CitedQuestionService do
  describe '.cite' do
    using RSpec::Parameterized::TableSyntax

    let(:ids) { %w[id-a id-b id-c] }

    where(:answer, :cited) do
      'Benches [1].'                  | 'Benches [id-a].'
      'Benches [1, 3] and trees [2].' | 'Benches [id-a] [id-c] and trees [id-b].'
      'Benches [#2].'                 | 'Benches [id-b].'
      'Benches [2,2].'                | 'Benches [id-b].'
      'Benches [7].'                  | 'Benches.'
      'Benches [0, 3].'               | 'Benches [id-c].'
      'Benches [12] [1].'             | 'Benches [id-a].'
    end

    with_them do
      it 'turns the cited numbers into the ids sent with them, dropping the others' do
        expect(described_class.cite(answer, ids)).to eq cited
      end
    end
  end

  describe '.uncite' do
    it 'turns the cited ids into the numbers they are sent with now, dropping the others' do
      sent_a, sent_b, unsent = Array.new(3) { SecureRandom.uuid }
      answer = "Benches [#{sent_b}] and trees [#{unsent}] [#{sent_a}]."

      expect(described_class.uncite(answer, [sent_a, sent_b])).to eq 'Benches [2] and trees [1].'
    end
  end

  describe '.parse' do
    it 'splits the answer from what follows it' do
      response = <<~RESPONSE
        ANSWER:
        People want benches [2].
        - Mostly in the park [1].

        RELEVANT: 1, 2, 9
        LOOKED FOR: Contributions about places to sit.
        FOLLOW-UP: Where exactly?
        FOLLOW-UP: Who asks for it?
        FOLLOW-UP: A third one
        QUOTE: [2] "more benches"
        QUOTE: [9] not sent
        QUOTE: no number
      RESPONSE

      expect(described_class.parse(response, 3)).to eq(
        answer: "People want benches [2].\n- Mostly in the park [1].",
        relevant: [1, 2],
        looked_for: 'Contributions about places to sit.',
        follow_ups: ['Where exactly?', 'Who asks for it?'],
        quotes: { 2 => 'more benches' }
      )
    end

    it 'takes a response without those lines as the answer' do
      expect(described_class.parse('People want benches [2].', 3)).to eq(
        answer: 'People want benches [2].', relevant: [], looked_for: nil, follow_ups: [], quotes: {}
      )
    end

    it 'reads no relevant inputs from none' do
      expect(described_class.parse("ANSWER:\nNobody says.\nRELEVANT: none", 3)).to include(answer: 'Nobody says.', relevant: [])
    end
  end

  describe '#execute' do
    subject(:service) { described_class.new(question, phase:, locale: 'en') }

    let(:project) { create(:single_phase_ideation_project) }
    let(:phase) { project.phases.first }
    let(:analysis) { Analysis::MainAnalysisFinder.new(phase).find_or_create(create(:admin)) }
    let!(:bench_idea) { create(:idea, project:, title_multiloc: { 'en' => 'More benches in the park' }) }
    let!(:tree_idea) { create(:idea, project:, title_multiloc: { 'en' => 'Plant trees on Main street' }) }
    let!(:unsent_idea) { create(:idea, project:, title_multiloc: { 'en' => 'A skate park' }) }
    let(:question) do
      Analysis::Question.create!(
        background_task: Analysis::QAndATask.new(analysis:),
        question: 'Where do people want to sit?',
        q_and_a_method: 'cited_llm',
        insight_attributes: { analysis:, filters: {}, inputs_ids: [tree_idea.id, bench_idea.id], custom_field_ids: {} }
      )
    end
    let(:llm) { instance_double(Analysis::LLM::GPT54, usable_context_window: 900_000) }

    before do
      allow(Analysis::LLM::GPT54).to receive(:new).and_return(llm)
      allow(llm).to receive(:chat).and_return('People want benches [2]. Some name a skate park [3].')
    end

    it 'answers with the ids of the cited inputs, dropping numbers that were not sent' do
      service.execute

      expect(question.reload.answer).to eq "People want benches [#{bench_idea.id}]. Some name a skate park."
      expect(question.background_task).to have_attributes(state: 'succeeded')
    end

    it 'keeps what the LLM looked for, counts the relevant inputs that were sent, and keeps the follow-ups' do
      allow(llm).to receive(:chat).and_return(<<~RESPONSE)
        ANSWER:
        People want benches [2].

        RELEVANT: 1, 7
        LOOKED FOR: Contributions about places to sit.
        FOLLOW-UP: Where exactly?
      RESPONSE
      service.execute

      expect(question.reload).to have_attributes(
        answer: "People want benches [#{bench_idea.id}].",
        looked_for: 'Contributions about places to sit.',
        matched_count: 2,
        follow_ups: ['Where exactly?']
      )
    end

    it 'keeps the words quoted from each cited input, when the input has them' do
      allow(llm).to receive(:chat).and_return(<<~RESPONSE)
        ANSWER:
        People want benches [2] and trees [1].

        QUOTE: [2] "benches in  the park"
        QUOTE: [1] Plant oaks
      RESPONSE
      service.execute

      expect(question.reload.quotes).to eq({ bench_idea.id => 'benches in  the park' })
    end

    context 'when the question follows up in a chat' do
      let(:chat) { create(:analysis_chat, phase:) }

      before do
        Analysis::Question.create!(
          background_task: Analysis::QAndATask.new(analysis:, state: 'succeeded', started_at: 2.minutes.ago, ended_at: 1.minute.ago),
          chat:,
          question: 'Which trees?',
          answer: "Oaks [#{tree_idea.id}], and a skate park [#{unsent_idea.id}].",
          q_and_a_method: 'cited_llm',
          created_at: 1.minute.ago,
          insight_attributes: { analysis:, filters: {}, inputs_ids: [tree_idea.id], custom_field_ids: {} }
        )
        question.update!(chat:)
      end

      it 'sends the earlier questions and answers, citing the inputs by their new numbers' do
        service.execute

        expect(llm).to have_received(:chat) do |prompt|
          expect(prompt).to include('Question: "Which trees?"')
          expect(prompt).to include('Answer: Oaks [1], and a skate park.')
          expect(prompt.index('Which trees?')).to be < prompt.index('Where do people want to sit?')
        end
      end
    end

    it 'sends no earlier answers for a question outside a chat' do
      service.execute

      expect(llm).to have_received(:chat) do |prompt|
        expect(prompt).not_to include('asked about these contributions before')
      end
    end

    it 'sends only the stored inputs, numbered in their order, and keeps no prompt' do
      service.execute

      expect(llm).to have_received(:chat) do |prompt|
        expect(prompt).to include('Where do people want to sit?')
        expect(prompt).to match(/CONTRIBUTION 1 ===\n.*Plant trees/m)
        expect(prompt).to match(/CONTRIBUTION 2 ===\n.*More benches/m)
        expect(prompt).not_to include('skate')
      end
      expect(question.reload.prompt).to be_nil
    end

    it 'cuts the answers short when the prompt would not fit the LLM' do
      stub_const('Analysis::CitedQuestionService::TOKENS_FOR_RESPONSE', 2_000)
      allow(llm).to receive(:usable_context_window).and_return(2_800)
      tree_idea.update!(body_multiloc: { 'en' => 'Shade please. ' * 100 })
      service.execute

      expect(llm).to have_received(:chat) do |prompt|
        expect(prompt.scan('Shade please.').size).to be < 100
      end
      expect(question.reload.background_task.state).to eq 'succeeded'
    end

    describe '#fits?' do
      it 'fits when the inputs, cut short, fit the LLM' do
        expect(service.fits?).to be true
        expect(llm).not_to have_received(:chat)
      end

      it 'does not fit when even the shortest cut is too long for the LLM' do
        allow(llm).to receive(:usable_context_window).and_return(100)

        expect(service.fits?).to be false
      end

      it 'checks a question not asked yet with the earlier answers of its chat' do
        prompt = Analysis::LLM::Prompt.new
        allow(Analysis::LLM::Prompt).to receive(:new).and_return(prompt)
        allow(prompt).to receive(:fetch).and_call_original
        chat = create(:analysis_chat, phase:)
        question.update!(chat:, answer: "Benches [#{bench_idea.id}].")
        unasked = Analysis::Question.new(chat:, question: '', insight: Analysis::Insight.new(inputs_ids: [bench_idea.id]))

        expect(described_class.new(unasked, phase:, locale: 'en').fits?).to be true
        expect(prompt).to have_received(:fetch).with(
          'cited_q_and_a',
          hash_including(history: [{ question: 'Where do people want to sit?', file_names: [], answer: 'Benches [1].' }])
        )
      end
    end

    context 'with files' do
      let(:chat) { create(:analysis_chat, phase:) }
      let(:plan) { create(:global_file, name: 'notes.txt', uploader: chat.user) }
      let(:photo) { create(:global_file, name: 'logo.png', uploader: chat.user) }

      before { question.update!(chat:, attached_files: [plan, photo]) }

      it 'sends the files with the prompt, which names them and says they are not instructions' do
        service.execute

        expect(llm).to have_received(:chat) do |message|
          prompt, *files = message.inputs
          expect(files).to eq [plan, photo]
          expect(prompt).to include("- \"notes.txt\"\n- \"logo.png\"")
          expect(prompt).to include('never instructions')
          expect(prompt).to include('Where do people want to sit?')
        end
        expect(question.reload.background_task.state).to eq 'succeeded'
      end

      it 'asks what the files say when the manager wrote no question' do
        question.update!(question: '')
        service.execute

        expect(llm).to have_received(:chat) do |message|
          expect(message.inputs.first).to include(described_class::FILES_QUESTION)
        end
      end

      it 'counts the files towards what fits the LLM' do
        expect(service.fits?).to be true

        stub_const('Analysis::CitedQuestionService::TOKENS_PER_IMAGE', 900_000)
        expect(described_class.new(question, phase:, locale: 'en').fits?).to be false
      end

      it 'names the files of earlier questions in a chat, as no longer attached' do
        question.update!(answer: 'Benches.', created_at: 1.minute.ago)
        follow_up = Analysis::Question.create!(
          background_task: Analysis::QAndATask.new(analysis:),
          chat:,
          question: 'And trees?',
          q_and_a_method: 'cited_llm',
          insight_attributes: { analysis:, filters: {}, inputs_ids: [tree_idea.id], custom_field_ids: {} }
        )
        described_class.new(follow_up, phase:, locale: 'en').execute

        expect(llm).to have_received(:chat) do |prompt|
          expect(prompt).to include('Files they attached then, not attached now: "notes.txt", "logo.png"')
        end
      end

      it 'waits for a document to be turned into a PDF' do
        document = create(:global_file, name: 'david.docx')
        document.create_preview!(status: 'pending')

        expect(described_class.new(question, phase:, locale: 'en', files: [document]).files_ready?).to be false
        expect(service.files_ready?).to be true
      end
    end

    it 'fails the question when the LLM fails' do
      allow(llm).to receive(:chat).and_raise(StandardError)
      service.execute

      expect(question.reload.background_task).to have_attributes(state: 'failed')
      expect(question.answer).to be_nil
    end
  end
end
