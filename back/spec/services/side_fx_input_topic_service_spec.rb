# frozen_string_literal: true

require 'rails_helper'

describe SideFxInputTopicService do
  let(:service) { described_class.new }
  let(:user) { create(:admin) }

  describe 'before_destroy' do
    let(:project) { create(:project) }
    let(:parent) { create(:input_topic, project:) }
    let(:subtopic) { create(:input_topic, project:, parent:) }

    it 'moves the inputs of a subtopic to its parent, keeping who set each tag' do
      manual = create(:idea, project:)
      auto = create(:idea, project:)
      IdeasInputTopic.create!(idea: manual, input_topic: subtopic, source: 'resident')
      IdeasInputTopic.create!(idea: auto, input_topic: subtopic, auto_tagging_method: 'nlp_topic')

      service.before_destroy(subtopic, user)
      subtopic.destroy!

      expect(parent.ideas_input_topics.pluck(:idea_id, :source, :auto_tagging_method))
        .to contain_exactly([manual.id, 'resident', nil], [auto.id, 'ai', 'nlp_topic'])
    end

    it 'leaves inputs that have a sibling subtopic on that sibling' do
      sibling = create(:input_topic, project:, parent:)
      idea = create(:idea, project:)
      IdeasInputTopic.create!(idea:, input_topic: subtopic)
      IdeasInputTopic.create!(idea:, input_topic: sibling)

      service.before_destroy(subtopic, user)
      subtopic.destroy!

      expect(idea.reload.input_topics).to eq [sibling]
    end
  end
end
