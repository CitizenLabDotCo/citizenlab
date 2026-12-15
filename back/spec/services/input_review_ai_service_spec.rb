# frozen_string_literal: true

require 'rails_helper'

RSpec.describe InputReviewAIService do
  subject(:service) { described_class.new(item) }

  let(:project) { create(:single_phase_native_survey_project) }
  let(:phase) { project.phases.first }
  let(:form) { create(:custom_form, participation_context: phase) }
  let!(:pet_field) { create(:custom_field_select, :with_options, resource: form, key: 'pet') }
  let!(:happy_field) { create(:custom_field_linear_scale, resource: form, key: 'happy', maximum: 5) }
  let!(:story_field) { create(:custom_field_multiline_text, resource: form, key: 'story') }
  let(:item) { create(:input_review_item, phase:, raw_text: 'I have a cat. Very happy here: 5!') }
  let(:llm) { instance_double(Analysis::LLM::ClaudeSonnet46) }
  let(:llm_response) { '{}' }

  before do
    allow(Analysis::LLM::ClaudeSonnet46).to receive(:new).and_return(llm)
    allow(llm).to receive(:chat).and_return(llm_response)
  end

  context 'for a message to a survey' do
    let(:llm_response) do
      <<~JSON
        ```json
        {"title": "A happy cat owner",
         "answers": {"pet": "option1", "happy": 5, "story": null, "unknown": "x"},
         "confidence": {"pet": "medium", "happy": "high", "story": "high"},
         "quotes": {"pet": ["I have a cat"], "happy": ["very happy here: 5", "made up"], "story": ["Very happy"]}}
        ```
      JSON
    end

    it 'matches the message to the questions, with a confidence for each and where the answers are' do
      service.execute

      expect(item.reload).to have_attributes(ai_status: 'succeeded')
      expect(item.ai_result).to eq(
        'title' => 'A happy cat owner',
        'answers' => { 'pet' => 'option1', 'happy' => 5 },
        'confidence' => { 'pet' => 'medium', 'happy' => 'high', 'story' => 'none' },
        # The quote of the unanswered story and the made up quote are dropped.
        'spans' => [[0, 12], [14, 32]]
      )
    end

    it 'sends the questions and the message to the LLM' do
      service.execute

      expect(llm).to have_received(:chat).with(a_string_including('key: pet', 'option1', 'maximum: 5', 'I have a cat'))
    end

    it 'asks for answers in the language of the message, with quotes copied as they are' do
      service.execute

      expect(llm).to have_received(:chat).with(
        a_string_including('name the language the message is written in', 'Never translate', 'Copy each quote exactly', 'answer in the language of the message above')
      )
    end

    context 'when an answer does not fit its question' do
      let(:llm_response) { '{"answers": {"pet": "dragon", "happy": 9}, "confidence": {"pet": "high", "happy": "high"}}' }

      it 'leaves it out' do
        service.execute

        expect(item.reload.ai_result['answers']).to eq({})
        expect(item.ai_result['spans']).to eq []
        expect(item.ai_result['confidence'].values.uniq).to eq ['none']
      end
    end
  end

  context 'for a group chat' do
    let(:item) { create(:input_review_item, phase:, kind: 'group_chat', raw_text: "Anna: shade please\nMo: open the toilets") }
    let(:llm_response) do
      <<~JSON
        {"title": "Riverside park", "contributions": [
          {"title": "Shade", "text": "Add shade.", "author_label": "Anna", "quotes": ["shade please"]},
          {"title": "", "text": ""},
          {"title": "Toilets", "text": "Open the toilets.", "author_label": "Mo", "quotes": ["Please open the toilets", "open the toilets"]}
        ]}
      JSON
    end

    it 'asks for the contributions in the language of the messages, with quotes copied as they are' do
      service.execute

      expect(llm).to have_received(:chat).with(
        a_string_including('name the language the messages are written in', 'Never translate', 'Copy each quote exactly', 'answer in the language of the messages above')
      )
    end

    it 'lists the contributions with text, and the passages they come from' do
      service.execute

      expect(item.reload.ai_result).to eq(
        'title' => 'Riverside park',
        'contributions' => [
          { 'title' => 'Shade', 'text' => 'Add shade.', 'author_label' => 'Anna', 'spans' => [[6, 18]] },
          { 'title' => 'Toilets', 'text' => 'Open the toilets.', 'author_label' => 'Mo', 'spans' => [[23, 39]] }
        ]
      )
    end
  end

  context 'when the LLM does not answer JSON' do
    let(:llm_response) { 'Sorry, I cannot help with that.' }

    it 'marks the reading as failed' do
      expect(ErrorReporter).to receive(:report).with(InputReviewAIService::ParseError)

      service.execute

      expect(item.reload).to have_attributes(ai_status: 'failed', ai_result: {})
    end
  end

  it 'does nothing for an item that is no longer pending' do
    item.update!(status: 'rejected', reject_reason: 'spam', raw_text: nil)

    service.execute

    expect(llm).not_to have_received(:chat)
  end
end
