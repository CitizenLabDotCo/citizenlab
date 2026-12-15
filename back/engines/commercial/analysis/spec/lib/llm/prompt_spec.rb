# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Analysis::LLM::Prompt do
  describe 'fetch' do
    let(:no_markdown) { /Do not use Markdown or any other markup/ }

    it 'tells the LLM not to use Markdown in the summarization prompt' do
      prompt = described_class.new.fetch('summarization', project_title: 'Park', inputs_text: 'text', language: 'English', include_comments: false)
      expect(prompt).to match(no_markdown)
    end

    it 'tells the LLM not to use Markdown in the comments summarization prompt' do
      prompt = described_class.new.fetch('comments_summarization', project_title: 'Park', input_text: 'idea', comments_text: 'comment', language: nil)
      expect(prompt).to match(no_markdown)
    end

    it 'tells the LLM not to use Markdown in the Q&A prompt' do
      prompt = described_class.new.fetch('q_and_a', project_title: 'Park', question: 'Why?', inputs_text: 'text', language: nil, include_comments: true)
      expect(prompt).to match(no_markdown)
    end
  end
end
