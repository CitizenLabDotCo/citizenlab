# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Analysis::CitedQuestionJob do
  subject(:job) { described_class.new }

  let(:phase) { create(:single_phase_ideation_project).phases.first }
  let(:question) { create(:analysis_question, chat: create(:analysis_chat, phase:)) }
  let(:service) { instance_double(Analysis::CitedQuestionService, files_ready?: files_ready, execute: nil) }
  let(:files_ready) { true }

  before { allow(Analysis::CitedQuestionService).to receive(:new).and_return(service) }

  describe '#run' do
    it 'answers the question' do
      job.run(question, phase, 'en')
      expect(service).to have_received(:execute)
    end

    context 'while a document is turned into a PDF' do
      let(:files_ready) { false }

      it 'waits for it' do
        expect { job.run(question, phase, 'en') }.to raise_error(Analysis::LLM::PreviewPendingError)
        expect(service).not_to have_received(:execute)
      end
    end
  end

  context 'when the chat is deleted before the answer comes' do
    it 'drops the job' do
      serialized = described_class.new(question, phase, 'en').serialize
      question.chat.destroy!

      expect { ActiveJob::Base.execute(serialized) }.not_to raise_error
      expect(service).not_to have_received(:execute)
    end
  end

  describe '#handle_error' do
    let(:error) { Analysis::LLM::PreviewPendingError.new }

    it 'tries again in 15 seconds while a document is turned into a PDF' do
      expect(job).to receive(:retry_in).with(15.seconds) # rubocop:disable RSpec/SubjectStub
      job.handle_error(error)
    end

    it 'fails the question when it gives up' do
      allow(job).to receive(:retry_in) # rubocop:disable RSpec/SubjectStub
      job.run(question, phase, 'en')
      job.handle_error(error)
      job.expire

      expect(question.background_task.reload).to have_attributes(state: 'failed', last_error_class: error.class.name)
    end
  end
end
