# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Analysis::AutoTagService do
  let(:project) { create(:single_phase_ideation_project) }
  let(:phase) { project.phases.first }
  let(:user) { create(:admin) }
  let(:custom_form) { create(:custom_form, :with_default_fields, participation_context: project) }
  let!(:analysis) { create(:analysis, main_custom_field: nil, additional_custom_fields: custom_form.custom_fields, project:) }
  let!(:ideas) { create_list(:idea, 2, project:, phases: [phase]) }

  def run!(auto_tagging_method, input_ids: ideas.map(&:id), topics: [])
    run = described_class.start!(phase:, user:, auto_tagging_method:, input_ids:, analysis:, topics:)
    described_class.new(run).execute
    run.reload
  end

  def auto_tags(idea)
    idea.reload.ideas_input_topics.auto.map { |tagging| [tagging.input_topic.title_multiloc.values.first, tagging.auto_tagging_method] }
  end

  describe '.start!' do
    it 'creates an auto-tagging task on the analysis for the inputs, and queues the run' do
      run = nil
      expect { run = described_class.start!(phase:, user:, auto_tagging_method: 'sentiment', input_ids: [ideas.first.id], analysis:) }
        .to have_enqueued_job(Analysis::AutoTagJob)

      expect(run).to have_attributes(phase:, user:, status: 'queued', input_ids: [ideas.first.id])
      expect(run.background_task).to have_attributes(analysis:, auto_tagging_method: 'sentiment')
    end
  end

  describe '.name_taken?' do
    let(:parking) { create(:input_topic, project:, title_multiloc: { 'en' => 'Parking' }) }

    it 'is false when the analysis has no tag of that name, or a custom one' do
      expect(described_class.name_taken?(analysis, [parking])).to be false

      create(:tag, analysis:, name: 'Parking', tag_type: 'custom')
      expect(described_class.name_taken?(analysis, [parking])).to be false
    end

    it 'is true when another method made a tag of that name' do
      create(:tag, analysis:, name: 'Parking', tag_type: 'nlp_topic')
      expect(described_class.name_taken?(analysis, [parking])).to be true
    end
  end

  describe 'applying the methods' do
    it 'applies the topics of "fully automated" as internal auto tags' do
      allow_any_instance_of(Analysis::AutoTaggingMethod::NLPTopic).to receive(:topic_modeling).and_return(%w[Bikes Parks])
      allow_any_instance_of(Analysis::AutoTaggingMethod::Base).to receive(:classify_input_text).and_return('Bikes', 'Other')

      run = run!('nlp_topic')

      expect(run).to have_attributes(status: 'succeeded', tags_count: 1)
      expect(ideas.map { |idea| auto_tags(idea) }).to contain_exactly([%w[Bikes nlp_topic]], [])
      expect(project.input_topics.find_by(title_multiloc: { 'en' => 'Bikes' })).to have_attributes(internal: true)
    end

    it 'applies the tags picked for "by label", on public tags too, as auto tags residents do not see' do
      bikes = create(:input_topic, project:, title_multiloc: { 'en' => 'Bikes' }, internal: true)
      parks = create(:input_topic, project:, title_multiloc: { 'en' => 'Parks' }, internal: false)
      ideas.first.update!(title_multiloc: { 'en' => 'A bike lane' })
      allow_any_instance_of(Analysis::AutoTaggingMethod::Base).to receive(:classify_input_text) do |_method, text, _topics|
        text.include?('A bike lane') ? 'Bikes' : 'Parks'
      end

      run = run!('label_classification', topics: [bikes, parks])

      expect(run.status).to eq 'succeeded'
      expect(auto_tags(ideas.first)).to eq [%w[Bikes label_classification]]
      expect(auto_tags(ideas.second)).to eq [%w[Parks label_classification]]
      expect(project.input_topics.count).to eq 2
      expect(parks.reload.ideas_input_topics.map(&:auto?)).to eq [true]
    end

    # By label can't classify into the analysis tag Fully automated made: the
    # controller refuses the tag first (name_taken?).
    it 'marks the tags an earlier "fully automated" run made as taken for "by label"' do
      allow_any_instance_of(Analysis::AutoTaggingMethod::NLPTopic).to receive(:topic_modeling).and_return(%w[Bikes])
      allow_any_instance_of(Analysis::AutoTaggingMethod::Base).to receive(:classify_input_text).and_return('Bikes')
      run!('nlp_topic')
      bikes = project.input_topics.find_by(title_multiloc: { 'en' => 'Bikes' })

      expect(described_class.name_taken?(analysis, [bikes])).to be true
    end

    it 'learns "by example" from the inputs a manager tagged' do
      bikes = create(:input_topic, project:, title_multiloc: { 'en' => 'Bikes' }, internal: true)
      example = create(:idea, project:, phases: [phase])
      IdeasInputTopic.create!(idea: example, input_topic: bikes)
      llm = instance_double(Analysis::LLM::GPT54)
      allow_any_instance_of(Analysis::AutoTaggingMethod::FewShotClassification).to receive(:gpt5).and_return(llm)
      allow(llm).to receive(:chat) do |prompt|
        expect(prompt).to include(example.title_multiloc['en'])
        "Bikes\nother"
      end

      run = run!('few_shot_classification', topics: [bikes])

      expect(run.status).to eq 'succeeded'
      expect(ideas.sum { |idea| auto_tags(idea).size }).to eq 1
      expect(example.reload.ideas_input_topics.sole).not_to be_auto
    end

    it 'writes sentiment, language and controversial onto the inputs, not as tags' do
      ideas.first.update!(title_multiloc: { 'en' => 'A lovely park' }, likes_count: 5, dislikes_count: 5)
      allow_any_instance_of(Analysis::AutoTaggingMethod::Sentiment).to receive(:sentiment_for_text) do |_method, text|
        text.include?('A lovely park') ? 'POSITIVE' : 'NEUTRAL'
      end
      allow_any_instance_of(Analysis::AutoTaggingMethod::Language).to receive(:language_for_text).and_return('nl')

      runs = %w[sentiment language controversial].map { |method| run!(method) }

      expect(runs.map(&:tags_count)).to eq [0, 0, 0]
      expect(IdeasInputTopic.count).to eq 0
      expect(project.input_topics.count).to eq 0
      expect(ideas.map { |idea| idea.reload.slice(:sentiment, :language, :controversial).values })
        .to contain_exactly(['positive', 'nl', true], ['neutral', 'nl', false])
    end

    it 'fails the run when the method fails, applying nothing' do
      allow_any_instance_of(Analysis::AutoTaggingMethod::Sentiment).to receive(:sentiment_for_text).and_raise('LLM down')

      expect(run!('sentiment')).to have_attributes(status: 'failed', done_count: 0, tags_count: 0)
      expect(ideas.map { |idea| idea.reload.sentiment }).to eq [nil, nil]
    end

    it 'counts the inputs it got through' do
      allow_any_instance_of(Analysis::AutoTaggingMethod::Sentiment).to receive(:sentiment_for_text).and_return('POSITIVE')

      expect(run!('sentiment')).to have_attributes(status: 'succeeded', done_count: 2)
    end

    it 'keeps what it found for the inputs it got through when the method fails partway' do
      allow_any_instance_of(Analysis::AutoTaggingMethod::Sentiment).to receive(:sentiment_for_text).and_return('POSITIVE')
      run!('sentiment')
      answers = [-> { 'NEGATIVE' }, -> { raise 'LLM down' }]
      allow_any_instance_of(Analysis::AutoTaggingMethod::Sentiment).to receive(:sentiment_for_text) { answers.shift.call }

      run = run!('sentiment')

      expect(run).to have_attributes(status: 'failed', done_count: 1)
      expect(ideas.map { |idea| idea.reload.sentiment }).to contain_exactly('negative', 'positive')
    end

    it 'removes sentiment tags left by earlier runs' do
      old_tag = create(:input_topic, project:, title_multiloc: { 'en' => 'sentiment +' }, internal: true)
      IdeasInputTopic.create!(idea: ideas.first, input_topic: old_tag, auto_tagging_method: 'sentiment')
      allow_any_instance_of(Analysis::AutoTaggingMethod::Sentiment).to receive(:sentiment_for_text).and_return('POSITIVE')

      run!('sentiment')

      expect(old_tag.reload.ideas).to be_empty
    end
  end

  describe 'running a method again' do
    let!(:manual) { create(:input_topic, project:, title_multiloc: { 'en' => 'Manual' }) }

    def run_topics!(topic, input_ids: ideas.map(&:id))
      allow_any_instance_of(Analysis::AutoTaggingMethod::NLPTopic).to receive(:topic_modeling).and_return([topic])
      allow_any_instance_of(Analysis::AutoTaggingMethod::Base).to receive(:classify_input_text).and_return(topic)
      run!('nlp_topic', input_ids:)
    end

    before do
      ideas.each { |idea| IdeasInputTopic.create!(idea:, input_topic: manual) }
      trees = create(:input_topic, project:, title_multiloc: { 'en' => 'Trees' }, internal: true)
      allow_any_instance_of(Analysis::AutoTaggingMethod::Base).to receive(:classify_input_text).and_return('Trees')
      run!('label_classification', topics: [trees])
      run_topics!('Bikes')
    end

    it "replaces that method's auto tags on the same inputs only, keeping manual and other auto tags" do
      run_topics!('Parks', input_ids: [ideas.first.id])

      expect(auto_tags(ideas.first)).to contain_exactly(%w[Parks nlp_topic], %w[Trees label_classification])
      expect(auto_tags(ideas.second)).to contain_exactly(%w[Bikes nlp_topic], %w[Trees label_classification])
      expect(ideas.map { |idea| idea.reload.input_topics }).to all(include(manual))
      expect(ideas.first.tags.where(tag_type: 'nlp_topic').pluck(:name)).to eq %w[Parks]
    end

    it 'leaves a manual tag manual when the method picks the same tag' do
      run_topics!('Manual')

      expect(ideas.first.reload.ideas_input_topics.find_by(input_topic: manual)).not_to be_auto
    end
  end
end
