# frozen_string_literal: true

require 'rails_helper'

describe InputTopicMergeService do
  let(:project) { create(:single_phase_ideation_project) }
  let(:topic) { create(:input_topic, project:) }
  let(:into) { create(:input_topic, project:) }
  let(:ideas) { create_list(:idea, 3, project:) }

  def merge
    described_class.new.merge!(topic, into:)
  end

  it 'moves the taggings onto the kept tag, keeping who set them, and deletes the merged tag' do
    IdeasInputTopic.create!(idea: ideas.first, input_topic: topic)
    IdeasInputTopic.create!(idea: ideas.second, input_topic: topic, auto_tagging_method: 'nlp_topic')

    expect(merge).to eq 2

    expect { topic.reload }.to raise_error(ActiveRecord::RecordNotFound)
    expect(into.ideas_input_topics.map { |tagging| [tagging.idea_id, tagging.auto_tagging_method] })
      .to contain_exactly([ideas.first.id, nil], [ideas.second.id, 'nlp_topic'])
  end

  it 'keeps one tagging per input, the one set by a person when there is one' do
    IdeasInputTopic.create!(idea: ideas.first, input_topic: topic)
    IdeasInputTopic.create!(idea: ideas.first, input_topic: into, auto_tagging_method: 'nlp_topic')
    IdeasInputTopic.create!(idea: ideas.second, input_topic: topic, auto_tagging_method: 'nlp_topic')
    IdeasInputTopic.create!(idea: ideas.second, input_topic: into)

    expect(merge).to eq 0

    expect(into.ideas_input_topics.map { |tagging| [tagging.idea_id, tagging.auto_tagging_method] })
      .to contain_exactly([ideas.first.id, nil], [ideas.second.id, nil])
  end

  it 'removes the parent tagging when the input moves onto a child tag' do
    parent = create(:input_topic, project:)
    into.update!(parent:)
    IdeasInputTopic.create!(idea: ideas.first, input_topic: parent)
    IdeasInputTopic.create!(idea: ideas.first, input_topic: topic)

    merge

    expect(ideas.first.reload.input_topics).to eq [into]
  end

  it 'points smart group rules on the merged tag at the kept tag' do
    rules = [
      { 'ruleType' => 'participated_in_topic', 'predicate' => 'in', 'value' => [topic.id, into.id] },
      { 'ruleType' => 'participated_in_topic', 'predicate' => 'not_in', 'value' => topic.id }
    ]
    group = create(:smart_group, rules:)

    merge

    expect(group.reload.rules.pluck('value')).to eq [[into.id], into.id]
    expect(group).to be_valid
  end

  it 'logs the deletion' do
    expect { merge }.to have_enqueued_job(LogActivityJob).with(anything, 'deleted', nil, anything, anything)
  end

  it 'refuses a tag with children, a tag of another project, and the tag itself' do
    create(:input_topic, project:, parent: topic)
    expect { merge }.to raise_error(described_class::MergeError, 'has_children')

    other = create(:input_topic)
    expect { described_class.new.merge!(other, into:) }.to raise_error(described_class::MergeError, 'other_project')
    expect { described_class.new.merge!(into, into:) }.to raise_error(described_class::MergeError, 'same_tag')
  end
end
