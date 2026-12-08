# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Analysis::DeleteChatJob do
  let(:deleted_at) { 1.hour.ago.change(usec: 0) }
  let!(:chat) { create(:analysis_chat, deleted_at:) }

  let(:file) { create(:global_file, uploader: chat.user) }

  before { create(:analysis_question, chat:, attached_files: [file]) }

  it 'destroys the deleted chat, its questions and the files sent with them' do
    expect { described_class.perform_now(chat.id, deleted_at.to_i) }
      .to change(Analysis::Chat.with_deleted, :count).by(-1)
      .and change(Analysis::Question, :count).by(-1)
    expect(Files::File.exists?(file.id)).to be false
  end

  it 'keeps a chat that was restored' do
    chat.restore!
    expect { described_class.perform_now(chat.id, deleted_at.to_i) }.not_to change(Analysis::Chat, :count)
  end

  it 'leaves a chat that was deleted again to its own job' do
    chat.update!(deleted_at: Time.current)
    expect { described_class.perform_now(chat.id, deleted_at.to_i) }.not_to change(Analysis::Chat.with_deleted, :count)
  end

  it 'does nothing when the chat is gone' do
    chat.destroy!
    expect { described_class.perform_now(chat.id, deleted_at.to_i) }.not_to raise_error
  end
end
