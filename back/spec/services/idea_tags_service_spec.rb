# frozen_string_literal: true

require 'rails_helper'

describe IdeaTagsService do
  subject(:service) { described_class.new }

  let(:project) { create(:single_phase_native_survey_project) }
  let(:responses) { create_list(:native_survey_response, 2, project:) }
  let(:parent) { create(:input_topic, project:) }
  let(:child) { create(:input_topic, project:, parent:) }
  let(:other) { create(:input_topic, project:) }

  before { create(:idea_status_proposed) }

  it 'adds a tag once, also to an input that has it already' do
    responses.first.input_topics << other

    service.update!(responses, add_topic_ids: [other.id])

    expect(responses.map { it.reload.input_topics }).to eq [[other], [other]]
  end

  it 'removes a tag' do
    responses.each { it.input_topics << other }

    service.update!(responses, remove_topic_ids: [other.id])

    expect(IdeasInputTopic.count).to eq 0
  end

  it 'replaces the parent with the added subtag' do
    responses.first.input_topics << parent

    service.update!(responses.take(1), add_topic_ids: [child.id])

    expect(responses.first.reload.input_topics).to eq [child]
  end

  it 'changes nothing when a tag belongs to another project' do
    foreign = create(:input_topic)

    expect { service.update!(responses, add_topic_ids: [other.id, foreign.id]) }
      .to raise_error(ActiveRecord::RecordNotFound)
    expect(IdeasInputTopic.count).to eq 0
  end

  it 'changes nothing when the inputs belong to several projects' do
    inputs = [*responses, create(:native_survey_response)]

    expect { service.update!(inputs, add_topic_ids: [other.id]) }
      .to raise_error(ActiveRecord::RecordNotFound)
    expect(IdeasInputTopic.count).to eq 0
  end
end
