# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Analysis::Chat do
  describe '.name_for' do
    it 'names a chat after its first question, on one line and cut short' do
      expect(described_class.name_for("What do people\n  want?")).to eq 'What do people want?'
      expect(described_class.name_for('a' * 100).length).to eq described_class::NAME_LENGTH
    end
  end

  it 'destroys its questions with it' do
    question = create(:analysis_question, chat: create(:analysis_chat))
    expect { question.chat.destroy! }.to change(Analysis::Question, :count).by(-1)
  end

  # An ideation phase's questions belong to the project's analysis, which stays.
  it 'is destroyed with its phase, with its questions and the files sent with them' do
    project = create(:project_with_two_future_ideation_phases)
    phase = project.phases.first
    chat = create(:analysis_chat, phase:)
    file = create(:global_file, uploader: chat.user)
    question = create(:analysis_question, chat:, insight_attributes: { analysis: create(:analysis, project:), filters: {} })
    question.update!(attached_files: [file])

    phase.destroy!

    expect(described_class.exists?(chat.id)).to be false
    expect(Analysis::Question.exists?(question.id)).to be false
    expect(Files::File.exists?(file.id)).to be false
  end

  describe 'a moved chat' do
    let(:question) { create(:analysis_question) }
    let!(:chat) { create(:analysis_chat, user: nil, moved_from_insight: question.insight, questions: [question]) }

    it { expect(chat).to be_moved }
    it { expect(described_class.moved).to eq [chat] }

    # The question stays one of the AI analysis screens.
    it 'keeps its question when destroyed, as with its phase' do
      chat.phase.destroy!

      expect(described_class.exists?(chat.id)).to be false
      expect(question.reload.chat_id).to be_nil
    end

    it 'is destroyed with the insight it was moved from' do
      question.insight.destroy!

      expect(described_class.exists?(chat.id)).to be false
    end
  end
end
