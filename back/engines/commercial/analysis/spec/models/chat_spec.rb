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
end
