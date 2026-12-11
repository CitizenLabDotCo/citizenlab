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

    expect(report).to include(tags_created: %w[Bikes Parks], taggings_copied: 3)
  end

  it 'creates internal project tags with the taggings, and leaves the analysis as it was' do
    report = move

    topics = project.input_topics.order(:created_at)
    expect(topics.map { |topic| topic.title_multiloc['en'] }).to eq %w[Bikes Parks]
    expect(topics.map(&:internal)).to eq [true, true]
    expect(topics.first.ideas).to match_array ideas
    expect(topics.second.ideas).to eq [ideas.first]
    expect(report).to include(tags_created: %w[Bikes Parks], tags_merged: [], taggings_copied: 3)
    expect(analysis.tags.reload.size).to eq 2
    expect(analysis.taggings.count).to eq 3
  end

  it 'adds nothing when run a second time' do
    move

    report = nil
    expect { report = move }
      .to not_change(InputTopic, :count)
      .and(not_change(IdeasInputTopic, :count))
    expect(report).to include(tags_created: [], tags_merged: %w[Bikes Parks], taggings_copied: 0)
  end

  it 'merges into an existing internal project tag of the same name' do
    internal_tag = create(:input_topic, project: project, title_multiloc: { 'en' => 'bikes' }, internal: true)

    report = move

    expect(internal_tag.reload.ideas).to match_array ideas
    expect(report).to include(tags_created: %w[Parks], tags_merged: %w[bikes], tags_kept_separate_from_public: [])
  end

  context 'when a public project tag has the name' do
    let!(:public_tag) { create(:input_topic, project: project, title_multiloc: { 'en' => 'bikes' }) }

    it 'copies the taggings onto a separate internal tag, and reports it' do
      report = move

      separate = project.input_topics.find { |topic| topic.title_multiloc['en'] == 'Bikes (AI analysis)' }
      expect(separate).to have_attributes(internal: true, ideas: match_array(ideas))
      expect(public_tag.reload.ideas).to be_empty
      expect(report).to include(tags_created: %w[Parks], tags_merged: [], tags_kept_separate_from_public: ['Bikes (AI analysis)'])
    end

    it 'reuses the separate tag and adds nothing when run a second time' do
      move

      report = nil
      expect { report = move }
        .to not_change(InputTopic, :count)
        .and(not_change(IdeasInputTopic, :count))
      expect(report).to include(tags_kept_separate_from_public: ['Bikes (AI analysis)'], taggings_copied: 0)
    end
  end

  it 'leaves out inputs that moved to another project' do
    ideas.second.update_columns(project_id: create(:single_phase_ideation_project).id)

    expect(move).to include(taggings_copied: 2)
  end

  it 'counts the tags it skips, and keeps platform topic tags as they are' do
    create(:tag, analysis: analysis, tag_type: 'language', name: 'en')
    create(:tag, analysis: analysis, tag_type: 'sentiment', name: 'positive')
    create(:tag, analysis: analysis, tag_type: 'platform_topic', name: 'Mobility')

    report = move

    expect(report[:skipped_tags]).to eq('language' => 1, 'sentiment' => 1, 'platform_topic' => 1)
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
      expect(report).to include(tags_created: %w[Bikes Parks], tags_merged: [], taggings_copied: 4)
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
