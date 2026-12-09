# frozen_string_literal: true

require 'rails_helper'

describe AIAssistant::ToolCall do
  describe '#overdue?' do
    it 'is true for calls awaiting the user longer than the TTL' do
      expect(build(:ai_assistant_tool_call, created_at: 25.hours.ago)).to be_overdue
      expect(build(:ai_assistant_tool_call, created_at: 1.hour.ago)).not_to be_overdue
      expect(build(:ai_assistant_tool_call, status: 'executed', created_at: 25.hours.ago)).not_to be_overdue
    end
  end

  describe '#question?' do
    it 'is true for calls of the tool that asks the user questions' do
      expect(build(:ai_assistant_tool_call, name: 'ask_user')).to be_question
      expect(build(:ai_assistant_tool_call, name: 'replace_form_fields')).not_to be_question
    end
  end

  describe '#result_for_llm' do
    it 'reports calls without a result as interrupted' do
      expect(build(:ai_assistant_tool_call, status: 'pending', result: nil).result_for_llm).to include('interrupted')
      expect(build(:ai_assistant_tool_call, status: 'executed', result: 'Done').result_for_llm).to eq('Done')
    end
  end
end
