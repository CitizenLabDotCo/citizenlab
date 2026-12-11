# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Analysis::DeleteUnsentQuestionFilesJob do
  let(:chat) { create(:analysis_chat) }

  def question_file(created_at)
    create(:global_file, category: 'ai_question', uploader: chat.user, created_at:)
  end

  it 'deletes the question files that were not sent for more than 24 hours' do
    unsent = question_file(25.hours.ago)
    sent = question_file(25.hours.ago)
    create(:analysis_question, chat:, attached_files: [sent])
    recent = question_file(23.hours.ago)
    other_global = create(:global_file, created_at: 25.hours.ago)
    project_file = create(:file, category: 'ai_question', created_at: 25.hours.ago)

    described_class.perform_now

    expect(Files::File.exists?(unsent.id)).to be false
    expect(Files::File.where(id: [sent, recent, other_global, project_file])).to contain_exactly(sent, recent, other_global, project_file)
  end
end
