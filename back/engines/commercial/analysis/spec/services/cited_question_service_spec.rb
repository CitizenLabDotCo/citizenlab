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
      allow(llm).to receive(:usable_context_window).and_return(2_500)
      tree_idea.update!(body_multiloc: { 'en' => 'Shade please. ' * 100 })
      service.execute

      expect(llm).to have_received(:chat) do |prompt|
        expect(prompt.scan('Shade please.').size).to be < 100
      end
      expect(question.reload.background_task.state).to eq 'succeeded'
    end

    it 'fails the question when the LLM fails' do
      allow(llm).to receive(:chat).and_raise(StandardError)
      service.execute

      expect(question.reload.background_task).to have_attributes(state: 'failed')
      expect(question.answer).to be_nil
    end
  end
end
