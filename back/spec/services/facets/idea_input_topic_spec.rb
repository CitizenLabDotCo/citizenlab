# frozen_string_literal: true

require 'rails_helper'

describe Facets::IdeaInputTopic do
  describe '#counts' do
    let(:project) { create(:project) }
    let(:parent_topic) { create(:input_topic, project:) }
    let(:child_topic) { create(:input_topic, project:, parent: parent_topic) }
    let(:other_topic) { create(:input_topic, project:) }

    it 'counts the ideas per topic' do
      create(:idea, project:, input_topics: [other_topic])
      create(:idea, project:, input_topics: [other_topic, parent_topic])

      expect(described_class.new.counts(Idea.all)).to eq({ other_topic.id => 2, parent_topic.id => 1 })
    end

    it 'counts the ideas of a child topic for its parent as well' do
      create(:idea, project:, input_topics: [child_topic])
      create(:idea, project:, input_topics: [parent_topic])

      expect(described_class.new.counts(Idea.all)).to eq({ parent_topic.id => 2, child_topic.id => 1 })
    end

    it 'counts an idea tagged with a parent topic and one of its children once for the parent' do
      idea = create(:idea, project:, input_topics: [child_topic])
      # Bypasses the join model, which would drop the parent tag.
      IdeasInputTopic.insert({ idea_id: idea.id, input_topic_id: parent_topic.id })

      expect(described_class.new.counts(Idea.all)).to eq({ parent_topic.id => 1, child_topic.id => 1 })
    end

    it 'only counts the given topics, and an idea only under the parent of a given topic' do
      internal_child = create(:input_topic, project:, parent: parent_topic, internal: true)
      create(:idea, project:, input_topics: [internal_child])
      create(:idea, project:, input_topics: [child_topic])

      counts = described_class.new(topics: InputTopic.publicly_visible).counts(Idea.all)

      expect(counts).to eq({ parent_topic.id => 1, child_topic.id => 1 })
    end

    it 'only counts the given taggings' do
      auto_tagged = create(:idea, project:)
      IdeasInputTopic.create!(idea: auto_tagged, input_topic: other_topic, auto_tagging_method: 'nlp_topic')
      create(:idea, project:, input_topics: [other_topic])

      counts = described_class.new(taggings: IdeasInputTopic.where(auto_tagging_method: nil)).counts(Idea.all)

      expect(counts).to eq({ other_topic.id => 1 })
    end

    it 'counts under the given key' do
      expect(described_class.new(key: 'public_input_topic_id').key).to eq 'public_input_topic_id'
    end

    it 'only counts the ideas in the scope' do
      create(:idea, project:, input_topics: [other_topic])
      create(:idea, input_topics: [other_topic])

      expect(described_class.new.counts(Idea.where(project:))).to eq({ other_topic.id => 1 })
    end
  end
end
