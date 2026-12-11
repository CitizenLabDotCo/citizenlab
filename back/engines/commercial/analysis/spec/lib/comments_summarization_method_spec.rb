# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Analysis::CommentsSummarizationMethod do
  describe 'Bogus summarization' do
    it 'generates a bogus summary from comments' do
      input = create(:idea)
      create_list(:comment, 5, idea: input)

      comments_summary = create(:comments_summary, idea: input, summary: nil)

      summarization_method = Analysis::CommentsSummarizationMethod::Bogus.new(comments_summary)

      expect { summarization_method.execute }
        .to change { comments_summary.summary }.from(nil).to(kind_of(String))
      expect(comments_summary.reload.summary.split.size).to eq 5
      expect(comments_summary.background_task).to have_attributes({
        state: 'succeeded',
        progress: nil
      })
    end
  end

  describe 'OnePassLLM summarization' do
    it 'generates summary using LLM with streaming response' do
      input = create(:idea)
      create_list(:comment, 3, idea: input)

      comments_summary = create(:comments_summary, idea: input, summary: nil)

      mock_llm = Analysis::LLM::GPT54.new
      summarization_method = Analysis::CommentsSummarizationMethod::OnePassLLM.new(comments_summary, llm: mock_llm)
      expect(mock_llm).to receive(:chat_async).with(kind_of(String)) do |prompt, &block|
        expect(prompt).to include('a very good idea')
        block.call 'Complete'
        block.call ' summary'
      end

      expect { summarization_method.execute }
        .to change { comments_summary.summary }.from(nil).to('Complete summary')
        .and change { comments_summary.prompt }.from(nil).to(kind_of(String))
        .and change { comments_summary.accuracy }.from(nil).to(0.9)
        .and change { comments_summary.reload.generated_at }.from(nil).to(be_present)

      expect(comments_summary.background_task).to have_attributes({
        state: 'succeeded',
        progress: nil
      })
    end
  end

  describe 'model selection' do
    let(:comments_summary) { create(:comments_summary) }

    it 'uses the default summarization model when no provider is configured' do
      expect(Analysis::CommentsSummarizationMethod::OnePassLLM.new(comments_summary).llm)
        .to be_a(Analysis::LLM::GPT54)
    end

    it 'uses the provider configured for comment summarization' do
      config = AppConfiguration.instance
      config.settings['core']['ai_providers'] = { 'sensemaking_comments_summarization' => 'aws_anthropic' }
      config.save!

      expect(Analysis::CommentsSummarizationMethod::OnePassLLM.new(comments_summary).llm)
        .to be_a(Analysis::LLM::ClaudeOpus46)
    end
  end
end
