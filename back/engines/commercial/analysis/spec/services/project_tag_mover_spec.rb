# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Analysis::ProjectTagMover do
  let(:project) { create(:single_phase_ideation_project) }
  let(:analysis) { create(:analysis, project: project) }
  let(:ideas) { create_list(:idea, 2, project: project) }

  let!(:bikes) { create(:tag, analysis: analysis, name: 'Bikes', tag_type: 'custom') }
  let!(:parks) { create(:tag, analysis: analysis, name: 'Parks', tag_type: 'nlp_topic') }

  before do
    # Survey responses take the default status.
    create(:idea_status_proposed)
    ideas.each { |idea| create(:tagging, tag: bikes, input: idea) }
    create(:tagging, tag: parks, input: ideas.first)
  end

  def move(dry_run: false)
    described_class.new(dry_run: dry_run).move_project!(project)
  end

  it 'changes nothing on a dry run, but reports what it would do' do
    report = nil

    expect { report = move(dry_run: true) }
      .to not_change(InputTopic, :count)
      .and(not_change(IdeasInputTopic, :count))

    expect(report).to include(
      tags_created: %w[Bikes Parks],
      taggings_added: 3,
      counts: { tags_created: 2, tags_reused: 0, clashes_with_public_tags: 0, taggings_added: 3 }
    )
  end

  it 'creates internal project tags with the taggings, as AI taggings, and leaves the analysis as it was' do
    report = move

    topics = project.input_topics.order(:created_at)
    expect(topics.map { |topic| topic.title_multiloc['en'] }).to eq %w[Bikes Parks]
    expect(topics.map(&:internal)).to eq [true, true]
    expect(topics.first.ideas).to match_array ideas
    expect(topics.second.ideas).to eq [ideas.first]
    expect(IdeasInputTopic.distinct.pluck(:auto_tagging_method)).to eq ['analysis']
    expect(report).to include(tags_created: %w[Bikes Parks], tags_reused: [], taggings_added: 3)
    expect(analysis.tags.reload.size).to eq 2
    expect(analysis.taggings.count).to eq 3
  end

  it 'records where each tagging it added came from' do
    move

    expect(Analysis::MovedTagging.all.map { |moved| [moved.tag, moved.analysis, moved.custom_field_id, moved.input_topic_created] })
      .to contain_exactly(*[[bikes, analysis, analysis.main_custom_field_id, true]] * 2, [parks, analysis, analysis.main_custom_field_id, true])
    expect(Analysis::MovedTagging.find_by(tag: parks).ideas_input_topic).to have_attributes(idea_id: ideas.first.id)
  end

  # Saved summaries and questions filter on the analysis's own tags, which the
  # move keeps, so their filters need no change.
  it 'keeps the filters of saved summaries working' do
    summary = create(:summary, insight_attributes: { analysis:, filters: { tag_ids: [bikes.id] } })
    filtered = -> { Analysis::InputsFinder.new(analysis, summary.insight.filters.symbolize_keys).execute.pluck(:id) }

    expect { move }.not_to change(&filtered)
    expect(filtered.call).to match_array ideas.map(&:id)
  end

  it 'skips analysis tags without taggings' do
    create(:tag, analysis: analysis, name: 'Empty')

    expect(move).to include(tags_created: %w[Bikes Parks], skipped_tags: { 'empty' => 1 })
  end

  it 'adds nothing when run a second time' do
    move

    report = nil
    expect { report = move }
      .to not_change(InputTopic, :count)
      .and(not_change(IdeasInputTopic, :count))
    expect(report).to include(tags_created: [], tags_reused: %w[Bikes Parks], taggings_added: 0)
  end

  it 'reuses an internal project tag of the same name, ignoring case and spaces' do
    internal_tag = create(:input_topic, project: project, title_multiloc: { 'en' => ' bikes ' }, internal: true)

    report = move

    expect(internal_tag.reload.ideas).to match_array ideas
    expect(report).to include(tags_created: %w[Parks], tags_reused: [' bikes '], clashes_with_public_tags: [])
  end

  it 'keeps a tagging the input already has as it was' do
    internal_tag = create(:input_topic, project: project, title_multiloc: { 'en' => 'Bikes' }, internal: true)
    manual = IdeasInputTopic.create!(idea: ideas.first, input_topic: internal_tag)

    expect(move).to include(taggings_added: 2)
    expect(manual.reload.auto_tagging_method).to be_nil
  end

  context 'when a public project tag has the name' do
    let!(:public_tag) { create(:input_topic, project: project, title_multiloc: { 'en' => 'bikes' }) }

    it 'reuses it, with taggings residents do not see, and reports the clash' do
      report = move

      expect(project.input_topics.count).to eq 2
      expect(project.input_topics.where("title_multiloc->>'en' LIKE '%(AI analysis)'")).to be_empty
      expect(public_tag.reload.ideas_input_topics.map(&:auto?)).to eq [true, true]
      expect(report).to include(tags_created: %w[Parks], tags_reused: %w[bikes], clashes_with_public_tags: %w[bikes])
      expect(report[:counts]).to include(clashes_with_public_tags: 1)
    end

    it 'adds nothing when run a second time' do
      move

      expect { move }
        .to not_change(InputTopic, :count)
        .and(not_change(IdeasInputTopic, :count))
    end
  end

  it 'leaves out inputs that moved to another project' do
    ideas.second.update_columns(project_id: create(:single_phase_ideation_project).id)

    expect(move).to include(taggings_added: 2)
  end

  it 'counts the tags it skips, and keeps platform topic tags as they are' do
    create(:tag, analysis: analysis, tag_type: 'platform_topic', name: 'Mobility')

    report = move

    expect(report[:skipped_tags]).to eq('platform_topic' => 1)
    expect(project.input_topics.count).to eq 2
  end

  it 'fills the sentiment, language and controversial attributes instead of making tags for them, keeping ones set before' do
    create(:tagging, input: ideas.first, tag: create(:tag, analysis: analysis, tag_type: 'language', name: 'nl'))
    create(:tagging, input: ideas.first, tag: create(:tag, analysis: analysis, tag_type: 'sentiment', name: 'sentiment +'))
    create(:tagging, input: ideas.second, tag: create(:tag, analysis: analysis, tag_type: 'sentiment', name: 'sentiment -'))
    create(:tagging, input: ideas.second, tag: create(:tag, analysis: analysis, tag_type: 'controversial', name: 'Controversial'))
    ideas.second.update_columns(sentiment: 'neutral')

    report = move

    expect(ideas.map { |idea| idea.reload.slice(:sentiment, :language, :controversial).values })
      .to eq [['positive', 'nl', nil], ['neutral', nil, true]]
    expect(report[:attributes_filled]).to eq(language: 1, sentiment: 1, controversial: 1)
    expect(report[:skipped_tags]).to eq({})
    expect(project.input_topics.count).to eq 2
  end

  context 'with the analyses of two survey questions' do
    let(:phase) { create(:native_survey_phase) }
    let(:project) { phase.project }
    let(:form) { create(:custom_form, participation_context: phase) }
    let(:analysis) { create(:survey_analysis, phase: phase, main_custom_field: create(:custom_field_text, resource: form)) }
    let(:other_analysis) { create(:survey_analysis, phase: phase, main_custom_field: create(:custom_field_text, resource: form)) }
    let(:ideas) { create_list(:native_survey_response, 2, project: project, creation_phase: phase, phases: [phase]) }

    it 'merges tags of the same name into one project tag' do
      other_bikes = create(:tag, analysis: other_analysis, name: 'bikes', tag_type: 'custom')
      response = create(:native_survey_response, project: project, creation_phase: phase, phases: [phase])
      create(:tagging, tag: other_bikes, input: response)

      report = move

      bikes_topic = project.input_topics.find { |topic| topic.title_multiloc['en'] == 'Bikes' }
      expect(project.input_topics.count).to eq 2
      expect(bikes_topic.ideas).to match_array(ideas + [response])
      expect(report).to include(tags_created: %w[Bikes Parks], tags_reused: [], taggings_added: 4)
      expect(Analysis::MovedTagging.where(tag: other_bikes).sole)
        .to have_attributes(analysis: other_analysis, custom_field_id: other_analysis.main_custom_field_id, input_topic_created: false)
    end
  end

  describe '#move_analysis!' do
    it 'moves one analysis' do
      expect(described_class.new(dry_run: false).move_analysis!(analysis)).to include(tags_created: %w[Bikes Parks])
    end
  end

  it 'moves a large analysis in a background job' do
    stub_const("#{described_class}::JOB_TAGGINGS_COUNT", 2)

    expect { move }.to have_enqueued_job(Analysis::ProjectTagMoveJob).with(analysis)
    expect(project.input_topics.count).to eq 0
  end
end
