# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'AI assistant tool calls' do
  explanation 'Changes proposed by the AI assistant. They only run once the user approves them.'

  before do
    header 'Content-Type', 'application/json'
    SettingsService.new.activate_feature!('ai_assistant')
  end

  let(:conversation) { create(:ai_assistant_conversation, status: 'awaiting_user') }
  let(:phase) { conversation.subject }
  let(:tool_call) do
    create(
      :ai_assistant_tool_call,
      message: create(:ai_assistant_message, conversation:, role: 'assistant'),
      arguments: {
        'fields' => [
          { 'input_type' => 'page', 'page_layout' => 'default', 'title_multiloc' => {} },
          { 'input_type' => 'text', 'title_multiloc' => { 'en' => 'What do you like?' }, 'required' => false, 'enabled' => true },
          { 'input_type' => 'page', 'page_layout' => 'default', 'key' => 'form_end', 'title_multiloc' => {} }
        ]
      },
      pinned_arguments: { 'container_type' => 'phase', 'container_id' => phase.id }
    )
  end
  let(:id) { tool_call.id }

  post 'web_api/v1/ai_assistant_tool_calls/:id/approve' do
    context 'when the owner' do
      before { header_token_for(conversation.user) }

      example 'Approve a proposed change', :active_job_que_adapter do
        do_request

        assert_status 200
        expect(response_data[:attributes]).to include(name: 'replace_form_fields', status: 'executed')
        expect(phase.reload.custom_form.custom_fields.map(&:input_type)).to eq(%w[page text page])
        expect(conversation.reload.status).to eq('running')
      end

      example '[error] Approve a change that was already decided', document: false do
        tool_call.update!(status: 'rejected')

        do_request

        assert_status 409
        expect(json_response_body.dig(:errors, :base, 0, :error)).to eq 'tool_call_not_awaiting_user'
      end

      example '[error] Approve an expired proposed change', document: false do
        tool_call.update!(created_at: 2.days.ago)

        do_request

        assert_status 422
        expect(json_response_body.dig(:errors, :base, 0, :error)).to eq 'tool_call_expired'
      end

      context 'when the call asks questions' do
        let(:tool_call) do
          create(
            :ai_assistant_tool_call,
            message: create(:ai_assistant_message, conversation:, role: 'assistant'),
            name: 'ask_user',
            arguments: { 'questions' => [{ 'question' => 'When should it start?', 'options' => %w[Soon Later] }] }
          )
        end

        example '[error] Approve the questions of the assistant', document: false do
          do_request

          assert_status 422
          expect(json_response_body.dig(:errors, :base, 0, :error)).to eq 'tool_call_needs_answers'
          expect(tool_call.reload.status).to eq('awaiting_user')
        end
      end
    end

    context 'when another super admin' do
      before { header_token_for(create(:super_admin)) }

      example '[error] Approve the proposed change of someone else', document: false do
        do_request
        assert_status 401
        expect(phase.reload.custom_form).to be_nil
      end
    end
  end

  post 'web_api/v1/ai_assistant_tool_calls/:id/reject' do
    with_options scope: :ai_assistant_tool_call do
      parameter :reason, 'Why the change is rejected; the assistant uses it to adjust', required: false
    end

    let(:reason) { 'Fewer questions please' }

    context 'when the owner' do
      before { header_token_for(conversation.user) }

      example 'Reject a proposed change', :active_job_que_adapter do
        do_request

        assert_status 200
        expect(response_data[:attributes]).to include(status: 'rejected', reason: 'Fewer questions please')
        expect(phase.reload.custom_form).to be_nil
      end
    end
  end

  post 'web_api/v1/ai_assistant_tool_calls/:id/answer' do
    with_options scope: :ai_assistant_tool_call do
      parameter :answers, <<~DESC.squish, required: true
        One answer to each question, with the question and the answer. The answer to a
        multi-select question is a list of strings: the options picked and any text the user wrote.
        Other answers are one string. A skipped question has an empty list or an empty string.
      DESC
    end

    let(:tool_call) do
      create(
        :ai_assistant_tool_call,
        message: create(:ai_assistant_message, conversation:, role: 'assistant'),
        name: 'ask_user',
        arguments: {
          'questions' => [
            { 'question' => 'When should it start?', 'options' => %w[Soon Later] },
            { 'question' => 'Who is it for?', 'options' => %w[Youth Seniors], 'multi_select' => true }
          ]
        }
      )
    end
    let(:answers) do
      [
        { question: 'When should it start?', answer: 'Soon' },
        { question: 'Who is it for?', answer: ['Youth', 'Students, 16 and over'] }
      ]
    end

    context 'when the owner' do
      before { header_token_for(conversation.user) }

      example 'Answer the questions of the assistant', :active_job_que_adapter do
        do_request

        assert_status 200
        expect(response_data[:attributes]).to include(status: 'executed', answers:)
        expect(conversation.reload.status).to eq('running')
      end

      example 'Skip every question', document: false do
        skipped = [
          { question: 'When should it start?', answer: '' },
          { question: 'Who is it for?', answer: [] }
        ]
        do_request(ai_assistant_tool_call: { answers: skipped })

        assert_status 200
        expect(response_data[:attributes]).to include(status: 'executed', answers: skipped)
      end

      example '[error] Answer questions that were not asked', document: false do
        do_request(ai_assistant_tool_call: { answers: [{ question: 'Where will it run?', answer: 'Online' }] })

        assert_status 422
        expect(json_response_body.dig(:errors, :answers, 0, :error)).to eq 'invalid'
        expect(tool_call.reload.status).to eq('awaiting_user')
      end
    end

    context 'when another super admin' do
      before { header_token_for(create(:super_admin)) }

      example '[error] Answer the questions asked to someone else', document: false do
        do_request
        assert_status 401
        expect(tool_call.reload.status).to eq('awaiting_user')
      end
    end
  end
end
