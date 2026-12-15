# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Analysis::Chat do
  describe '.name_for' do
    it 'names a chat after its first question, on one line and cut short' do
      expect(described_class.name_for("What do people\n  want?")).to eq 'What do people want?'
      expect(described_class.name_for('a' * 100).length).to eq described_class::NAME_LENGTH
    end
  end

  describe '#soft_delete!' do
    it 'hides the chat and plans its destruction' do
      chat = create(:analysis_chat)

      freeze_time do
        expect { chat.soft_delete! }
          .to have_enqueued_job(Analysis::DeleteChatJob).with(chat.id, Time.current.to_i).at(1.hour.from_now)
      end
      expect(described_class.find_by(id: chat.id)).to be_nil
      expect(described_class.with_deleted.find(chat.id)).to be_present
    end
  end

  describe '#restore!' do
    it 'shows the chat again' do
      chat = create(:analysis_chat, deleted_at: 1.minute.ago)
      chat.restore!
      expect(described_class.find(chat.id)).to eq chat
    end
  end

  it 'destroys its questions with it' do
    question = create(:analysis_question, chat: create(:analysis_chat))
    expect { question.chat.destroy! }.to change(Analysis::Question, :count).by(-1)
  end
end
