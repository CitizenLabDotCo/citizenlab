# frozen_string_literal: true

require 'rails_helper'

describe AIAssistant::ToolCallDecider do
  let(:conversation) { create(:ai_assistant_conversation, status: 'awaiting_user') }
  let(:user) { conversation.user }
  let(:phase) { conversation.subject }
  let(:assistant_message) { create(:ai_assistant_message, conversation:, role: 'assistant', content: nil) }
  let(:fields) do
    [
      { 'input_type' => 'page', 'page_layout' => 'default', 'title_multiloc' => {} },
      { 'input_type' => 'text', 'title_multiloc' => { 'en' => 'What do you like?' }, 'required' => false, 'enabled' => true },
      { 'input_type' => 'page', 'page_layout' => 'default', 'key' => 'form_end', 'title_multiloc' => {} }
    ]
  end
  let(:pinned_arguments) { { 'container_type' => 'phase', 'container_id' => phase.id } }
  let!(:tool_call) do
    create(:ai_assistant_tool_call, message: assistant_message, arguments: { 'fields' => fields }, pinned_arguments:)
  end

  describe '#approve!' do
    it 'runs the tool as the user and continues the conversation' do
      expect { expect(described_class.new(tool_call, user).approve!).to eq(:ok) }
        .to have_enqueued_job(AIAssistant::TurnJob).with(conversation)
        .and have_enqueued_job(LogActivityJob).with(tool_call, 'approved', user, anything, hash_including(channel: 'ai_assistant'))

      expect(tool_call.reload).to have_attributes(status: 'executed', decided_by: user, decided_at: be_present)
      expect(tool_call.result).to include('Replaced fields')
      expect(phase.reload.custom_form.custom_fields.map(&:input_type)).to eq(%w[page text page])
      expect(conversation.reload).to have_attributes(status: 'running', turn_started_at: be_within(1.minute).of(Time.current))
    end

    it 'fails without changes when the form changed since the call' do
      create(:custom_form, participation_context: phase, fields_last_updated_at: Time.current)
      tool_call.update!(pinned_arguments: pinned_arguments.merge('fields_last_updated_at' => 1.hour.ago.iso8601))

      described_class.new(tool_call, user).approve!

      expect(tool_call.reload).to have_attributes(status: 'failed', result: include('stale_data'))
      expect(phase.custom_form.reload.custom_fields).to be_empty
    end

    it 'fails without changes when a form was built since a call for a survey without one' do
      form = create(:custom_form, participation_context: phase)
      hand_built = create(:custom_field_page, resource: form)

      described_class.new(tool_call, user).approve!

      expect(tool_call.reload).to have_attributes(status: 'failed', result: include('stale_data'))
      expect(form.reload.custom_fields).to eq([hand_built])
    end

    it 'waits for the other calls awaiting the user before continuing' do
      create(:ai_assistant_tool_call, message: assistant_message)

      expect { described_class.new(tool_call, user).approve! }.not_to have_enqueued_job(AIAssistant::TurnJob)
      expect(conversation.reload.status).to eq('awaiting_user')
    end

    it 'does not continue a conversation that stopped waiting while the tool ran' do
      surface = AIAssistant::Surface.for(conversation)
      allow(AIAssistant::Surface).to receive(:for).and_return(surface)
      allow(surface.tool('replace_form_fields')).to receive(:call).and_wrap_original do |call, *args|
        # What "New chat" does to the previous conversation.
        AIAssistant::Conversation.find(conversation.id).expire_calls_awaiting_user!
        call.call(*args)
      end

      expect { described_class.new(tool_call, user).approve! }.not_to have_enqueued_job(AIAssistant::TurnJob)
      expect(tool_call.reload.status).to eq('executed')
      expect(conversation.reload.status).to eq('idle')
    end

    it 'refuses a call that was already decided' do
      tool_call.update!(status: 'rejected')

      expect(described_class.new(tool_call, user).approve!).to eq(:not_awaiting_user)
    end

    it 'refuses when the conversation is not waiting for a decision' do
      conversation.update!(status: 'running')

      expect(described_class.new(tool_call, user).approve!).to eq(:busy)
    end

    it 'expires calls awaiting the user longer than the TTL' do
      tool_call.update!(created_at: 25.hours.ago)

      expect(described_class.new(tool_call, user).approve!).to eq(:expired)
      expect(tool_call.reload.status).to eq('expired')
      expect(conversation.reload.status).to eq('idle')
      expect(phase.reload.custom_form).to be_nil
    end

    it 'refuses a call that already expired' do
      tool_call.update!(status: 'expired')
      conversation.update!(status: 'idle')

      expect(described_class.new(tool_call, user).approve!).to eq(:expired)
    end
  end

  describe '#reject!' do
    it 'sends the reason back to the model without running the tool' do
      expect { described_class.new(tool_call, user).reject!('Fewer questions please') }
        .to have_enqueued_job(AIAssistant::TurnJob).with(conversation)

      expect(tool_call.reload).to have_attributes(status: 'rejected', reason: 'Fewer questions please', decided_by: user)
      expect(JSON.parse(tool_call.result)).to eq('denied' => true, 'reason' => 'Fewer questions please')
      expect(phase.reload.custom_form).to be_nil
    end
  end

  describe '#answer!' do
    let(:question) do
      create(
        :ai_assistant_tool_call,
        message: assistant_message,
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
        { 'question' => 'When should it start?', 'answer' => 'Soon' },
        { 'question' => 'Who is it for?', 'answer' => ['Youth', 'Students, 16 and over'] }
      ]
    end

    before { tool_call.update!(status: 'executed') }

    it 'stores the answers as the result of the questions and continues the conversation' do
      expect { expect(described_class.new(question, user).answer!(answers)).to eq(:ok) }
        .to have_enqueued_job(AIAssistant::TurnJob).with(conversation)
        .and have_enqueued_job(LogActivityJob).with(question, 'answered', user, anything, hash_including(channel: 'ai_assistant'))

      expect(question.reload).to have_attributes(status: 'executed', decided_by: user)
      expect(JSON.parse(question.result)).to eq('answers' => answers)
    end

    it 'refuses to mark a change as done with answers' do
      tool_call.update!(status: 'awaiting_user')

      expect(described_class.new(tool_call, user).answer!(answers)).to eq(:needs_approval)
      expect(tool_call.reload.status).to eq('awaiting_user')
    end

    it 'refuses to approve or reject the questions' do
      expect(described_class.new(question, user).approve!).to eq(:needs_answers)
      expect(described_class.new(question, user).reject!).to eq(:needs_answers)
      expect(question.reload.status).to eq('awaiting_user')
    end

    it 'refuses answers to questions already answered' do
      question.update!(status: 'executed')

      expect(described_class.new(question, user).answer!(answers)).to eq(:not_awaiting_user)
    end

    it 'refuses answers to expired questions before checking the answers' do
      question.update!(created_at: 25.hours.ago)

      expect(described_class.new(question, user).answer!([{ 'question' => 'Where will it run?', 'answer' => 'Online' }])).to eq(:expired)
      expect(question.reload.status).to eq('expired')
      expect(described_class.new(question, user).answer!(answers)).to eq(:expired)
    end

    context 'when the user skips questions' do
      using RSpec::Parameterized::TableSyntax

      where(:case_name, :given_answers) do
        'one question'   | [{ 'question' => 'When should it start?', 'answer' => 'Soon' }, { 'question' => 'Who is it for?', 'answer' => [] }]
        'every question' | [{ 'question' => 'When should it start?', 'answer' => '' }, { 'question' => 'Who is it for?', 'answer' => [] }]
      end

      with_them do
        it 'stores the answers given and continues the conversation' do
          expect { expect(described_class.new(question, user).answer!(given_answers)).to eq(:ok) }
            .to have_enqueued_job(AIAssistant::TurnJob).with(conversation)

          expect(question.reload.status).to eq('executed')
          expect(JSON.parse(question.result)).to eq('answers' => given_answers)
        end
      end
    end

    context 'with answers that do not answer each question once' do
      using RSpec::Parameterized::TableSyntax

      where(:case_name, :invalid_answers) do
        'no answers'        | []
        'a missing answer'  | [{ 'question' => 'When should it start?', 'answer' => 'Soon' }]
        'a repeated answer' | [{ 'question' => 'When should it start?', 'answer' => 'Soon' }, { 'question' => 'When should it start?', 'answer' => 'Later' }]
        'no question'       | [{ 'answer' => 'Soon' }, { 'question' => 'Who is it for?', 'answer' => %w[Youth] }]
        'another question'  | [{ 'question' => 'Where will it run?', 'answer' => 'Online' }, { 'question' => 'Who is it for?', 'answer' => %w[Youth] }]
      end

      with_them do
        it 'refuses them' do
          expect(described_class.new(question, user).answer!(invalid_answers)).to eq(:invalid_answers)
          expect(question.reload.status).to eq('awaiting_user')
        end
      end
    end

    context 'with an answer of the wrong shape' do
      using RSpec::Parameterized::TableSyntax

      where(:case_name, :start_answer, :audience_answer) do
        'a blank answer'                     | ' '      | %w[Youth]
        'a null answer'                      | nil      | %w[Youth]
        'a list for a single-choice answer'  | %w[Soon] | %w[Youth]
        'a number'                           | 3        | %w[Youth]
        'a string for a multi-select answer' | 'Soon'   | 'Youth'
        'a blank item in the list'           | 'Soon'   | ['Youth', ' ']
      end

      with_them do
        it 'refuses it' do
          invalid_answers = [
            { 'question' => 'When should it start?', 'answer' => start_answer },
            { 'question' => 'Who is it for?', 'answer' => audience_answer }
          ]

          expect(described_class.new(question, user).answer!(invalid_answers)).to eq(:invalid_answers)
          expect(question.reload.status).to eq('awaiting_user')
        end
      end
    end

    it 'refuses answers longer than a message' do
      long_answers = [
        { 'question' => 'When should it start?', 'answer' => 'a' * AIAssistant::Message::MAX_CONTENT_LENGTH },
        { 'question' => 'Who is it for?', 'answer' => %w[Youth] }
      ]

      expect(described_class.new(question, user).answer!(long_answers)).to eq(:too_long)
      expect(question.reload.status).to eq('awaiting_user')
    end

    it 'measures the text of the answers, not their JSON' do
      # JSON escapes '&' into 6 characters.
      answers_as_long_as_a_message = [
        { 'question' => 'When should it start?', 'answer' => '&' * (AIAssistant::Message::MAX_CONTENT_LENGTH - 'Youth'.length) },
        { 'question' => 'Who is it for?', 'answer' => %w[Youth] }
      ]

      expect(described_class.new(question, user).answer!(answers_as_long_as_a_message)).to eq(:ok)
    end
  end
end
