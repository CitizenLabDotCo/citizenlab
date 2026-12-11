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

  it 'makes an auto tag a manual one when a manager adds it' do
    IdeasInputTopic.create!(idea: responses.first, input_topic: other, auto_tagging_method: 'nlp_topic')

    service.update!(responses.take(1), add_topic_ids: [other.id])

    expect(responses.first.ideas_input_topics.sole).not_to be_auto
  end

  it 'removes one auto tag, leaving the others' do
    IdeasInputTopic.create!(idea: responses.first, input_topic: other, auto_tagging_method: 'nlp_topic')
    IdeasInputTopic.create!(idea: responses.first, input_topic: parent, auto_tagging_method: 'nlp_topic')

    service.update!(responses.take(1), remove_topic_ids: [other.id])

    expect(responses.first.reload.input_topics).to eq [parent]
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

  describe '#form_topic_ids' do
    let(:project) { create(:single_phase_ideation_project) }
    let(:idea) { create(:idea, project:, input_topics: [internal_tag, public_tag]) }
    let(:internal_tag) { create(:input_topic, project:, internal: true) }
    let(:public_tag) { create(:input_topic, project:) }
    let(:other_public_tag) { create(:input_topic, project:) }
    let(:requested_ids) { [internal_tag.id, other_public_tag.id] }

    it 'lets a moderator pick internal tags' do
      user = create(:project_moderator, projects: [project])

      expect(service.form_topic_ids(requested_ids, project:, input: idea, user:)).to eq requested_ids
    end

    it 'drops the internal tags a resident picks, and keeps the ones the input has' do
      new_ids = service.form_topic_ids(requested_ids, project:, user: create(:user))
      updated_ids = service.form_topic_ids([other_public_tag.id], project:, input: idea, user: idea.author)

      expect(new_ids).to eq [other_public_tag.id]
      expect(updated_ids).to contain_exactly(other_public_tag.id, internal_tag.id)
    end
  end
end
