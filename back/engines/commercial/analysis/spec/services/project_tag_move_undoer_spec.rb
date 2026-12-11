# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Analysis::ProjectTagMoveUndoer do
  let(:project) { create(:single_phase_ideation_project) }
  let(:analysis) { create(:analysis, project: project) }
  let(:ideas) { create_list(:idea, 2, project: project) }
  let!(:public_tag) { create(:input_topic, project: project, title_multiloc: { 'en' => 'Parks' }) }

  before do
    bikes = create(:tag, analysis: analysis, name: 'Bikes')
    parks = create(:tag, analysis: analysis, name: 'Parks')
    ideas.each { |idea| create(:tagging, tag: bikes, input: idea) }
    create(:tagging, tag: parks, input: ideas.first)
    IdeasInputTopic.create!(idea: ideas.second, input_topic: public_tag)
    Analysis::ProjectTagMover.new(dry_run: false).move_project!(project)
  end

  def bikes_topic
    project.input_topics.find { |topic| topic.title_multiloc['en'] == 'Bikes' }
  end

  it 'changes nothing on a dry run, but reports what it would do' do
    report = nil
    expect { report = described_class.new.undo! }
      .to not_change(InputTopic, :count)
      .and(not_change(IdeasInputTopic, :count))

    expect(report).to eq [{ project_id: project.id, project_slug: project.slug, taggings_removed: 3, taggings_kept: 0, tags_deleted: ['Bikes'] }]
  end

  it 'removes the taggings the move added and the tags it made, and keeps the rest' do
    described_class.new(dry_run: false).undo!

    expect(project.input_topics.reload).to eq [public_tag]
    expect(public_tag.ideas_input_topics.map { |tagging| [tagging.idea_id, tagging.auto?] }).to eq [[ideas.second.id, false]]
    expect(Analysis::MovedTagging.count).to eq 0
    expect(analysis.taggings.count).to eq 3
  end

  it 'keeps a tagging a person took over, and its tag' do
    IdeaTagsService.new.update!([ideas.first], add_topic_ids: [bikes_topic.id])

    report = described_class.new(dry_run: false).undo!

    expect(report.sole).to include(taggings_removed: 2, taggings_kept: 1, tags_deleted: [])
    expect(bikes_topic.ideas).to eq [ideas.first]
  end

  it 'can move again after an undo' do
    described_class.new(dry_run: false).undo!

    expect(Analysis::ProjectTagMover.new(dry_run: false).move_project!(project)).to include(taggings_added: 3)
  end
end
