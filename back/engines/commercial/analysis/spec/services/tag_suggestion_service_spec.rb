# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Analysis::TagSuggestionService do
  subject(:service) { described_class.new(run) }

  let(:project) { create(:single_phase_ideation_project) }
  let(:phase) { project.phases.first }
  let!(:parking) { create(:input_topic, project:, title_multiloc: { 'en' => 'Parking' }) }
  let!(:car_idea) { create(:idea, project:, title_multiloc: { 'en' => 'More car parking downtown' }) }
  let!(:bike_idea) { create(:idea, project:, title_multiloc: { 'en' => 'Bike lanes on Main street' }) }
  let!(:bike_parking_idea) { create(:idea, project:, title_multiloc: { 'en' => 'Bike parking at the station' }) }
  let(:suggest_new_tags) { true }
  let(:run) do
    Analysis::TagSuggestionRun.create!(
      phase:,
      locale: 'en',
      suggest_new_tags:,
      input_ids: [car_idea.id, bike_idea.id, bike_parking_idea.id],
      total_count: 3
    )
  end
  let(:llm) { instance_double(Analysis::LLM::GPT4oMini) }
  # Which tags fit an input, by the words in its text.
  let(:keywords) { { 'Parking' => 'parking', 'Cycling' => 'bike' } }

  before do
    allow(Analysis::LLM::GPT4oMini).to receive(:new).and_return(llm)
    allow(llm).to receive(:chat) { |prompt| fake_llm_response(prompt) }
  end

  # Answers the prompts as an LLM would, without calling one.
  def fake_llm_response(prompt)
    return "- Cycling\n- parking\n" if prompt.include?('propose new tags')

    tags = prompt.scan(/^(\d+)\. (.+)$/).to_h { |number, name| [name.strip, number] }
    contributions = prompt.split(/^=== CONTRIBUTION (\d+) ===$/).drop(1).each_slice(2)
    contributions.map do |number, text|
      fitting = tags.select { |name, _| keywords[name] && text.downcase.include?(keywords[name]) }.values
      "#{number}: #{fitting.any? ? fitting.join(', ') : 'none'}"
    end.join("\n")
  end

  describe '#execute' do
    it 'suggests existing and new tags, and keeps only ids and tag names' do
      service.execute

      expect(run.reload.status).to eq 'succeeded'
      expect(run.suggestions).to match [
        { 'topic_id' => parking.id, 'input_ids' => contain_exactly(car_idea.id, bike_parking_idea.id) },
        { 'name' => 'Cycling', 'input_ids' => contain_exactly(bike_idea.id, bike_parking_idea.id) }
      ]
      stored = run.attributes.to_json
      expect(stored).not_to include('Main street')
      expect(stored).not_to include('downtown')
    end

    it 'does not propose a new tag that is already a project tag' do
      service.execute

      expect(run.reload.suggestions.pluck('name').compact).to eq ['Cycling']
    end

    it 'does not suggest a tag an input already has' do
      car_idea.input_topics << parking
      service.execute

      expect(run.reload.suggestions.first).to eq({ 'topic_id' => parking.id, 'input_ids' => [bike_parking_idea.id] })
    end

    context 'when the run may not propose new tags' do
      let(:suggest_new_tags) { false }

      it 'only classifies into the project tags' do
        service.execute

        expect(llm).not_to have_received(:chat).with(include('propose new tags'))
        expect(run.reload.suggestions.pluck('topic_id')).to eq [parking.id]
      end
    end

    it 'ignores answers that point at unknown inputs or tags' do
      allow(llm).to receive(:chat).and_return("1: 1, 7\n9: 1\n0: 1\nnot a line")
      run.update!(suggest_new_tags: false)
      service.execute

      expect(run.reload.suggestions).to eq [{ 'topic_id' => parking.id, 'input_ids' => [run.input_ids.first] }]
    end

    it 'marks the run as failed when the LLM fails' do
      allow(llm).to receive(:chat).and_raise(StandardError)
      expect(ErrorReporter).to receive(:report)

      service.execute

      expect(run.reload).to have_attributes(status: 'failed', suggestions: [])
    end
  end

  describe '#input_titles' do
    it 'reads the title of an idea' do
      expect(service.input_titles([bike_idea.id])).to eq({ bike_idea.id => 'Bike lanes on Main street' })
    end

    context 'for a survey response' do
      let(:project) { create(:single_phase_native_survey_project) }
      let(:form) { create(:custom_form, participation_context: phase) }
      let!(:pet_field) { create(:custom_field_select, :with_options, resource: form, key: 'pet') }
      let!(:comment_field) { create(:custom_field_text, resource: form, key: 'comment') }
      let(:survey_response) do
        create(:idea_status_proposed)
        create(:native_survey_response, project:, creation_phase: phase, custom_field_answers: [
          build(:custom_field_answer, custom_field: pet_field, value: 'option1'),
          build(:custom_field_answer, custom_field: comment_field, value: 'More benches in the park')
        ])
      end

      it 'reads the first written answer before any choice' do
        expect(service.input_titles([survey_response.id])).to eq({ survey_response.id => 'More benches in the park' })
      end
    end
  end
end
