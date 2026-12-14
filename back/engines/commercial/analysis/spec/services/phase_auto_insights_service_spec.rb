# frozen_string_literal: true

require 'rails_helper'

describe Analysis::PhaseAutoInsightsService do
  subject(:service) { described_class.new(phase, Idea.where(project:)) }

  let!(:gender) { create(:custom_field_gender, :with_options) }
  let(:project) { create(:single_phase_ideation_project) }
  let(:phase) { project.phases.first }
  let(:analysis) { Analysis::MainAnalysisFinder.new(phase).find_or_create(create(:admin)) }
  let!(:cycling) { create(:tag, analysis:, tag_type: 'nlp_topic', name: 'Cycling') }
  let!(:safety) { create(:tag, analysis:, tag_type: 'custom', name: 'Safety') }

  # 20 men post about cycling and 20 women about safety: each group posts
  # clearly more than average about its own tag, and clearly less about the
  # other.
  let!(:men) { Array.new(20) { user_answering('male') } }
  let!(:women) { Array.new(20) { user_answering('female') } }
  let!(:cycling_ideas) { men.map { |man| tagged_idea(man, cycling) } }
  let!(:safety_ideas) { women.map { |woman| tagged_idea(woman, safety) } }

  let(:male) { service.bins(gender).find { |bin| bin.custom_field_option.key == 'male' } }
  let(:female) { service.bins(gender).find { |bin| bin.custom_field_option.key == 'female' } }

  def user_answering(gender_key)
    create(:user, custom_field_answers: [build(:custom_field_answer, custom_field: gender, value: gender_key)])
  end

  def tagged_idea(author, tag)
    create(:idea, project:, phases: [phase], author:).tap { |idea| create(:tagging, tag:, input: idea) }
  end

  def cell(cells, tag, bin)
    cells.find { |item| item.row == tag && item.column == bin }
  end

  describe '#tags' do
    it "is the tags of the phase's main analysis, not the project tags" do
      create(:input_topic, project:)
      expect(service.tags).to eq [cycling, safety]
    end

    it 'leaves out the example tags of a new analysis' do
      expect(analysis.tags.where(tag_type: 'onboarding_example')).to be_present
      expect(service.tags).to eq [cycling, safety]
    end

    it 'leaves out the tags of an analysis of one question' do
      create(:tag, analysis: create(:analysis, project:))
      expect(service.tags).to eq [cycling, safety]
    end
  end

  describe '#custom_fields' do
    it 'is the demographic questions of the phase' do
      expect(service.custom_fields).to eq [gender]
    end
  end

  describe '#bins' do
    it 'makes one bin per option, in the order of the options' do
      expect(service.bins(gender).map { |bin| bin.custom_field_option.key }).to eq %w[male female unspecified]
    end
  end

  describe '#heatmap' do
    it 'counts the ideas per auto tag and answer, and tells which stand out' do
      cells = service.heatmap(unit: 'inputs', custom_field: gender)

      expect(cells.size).to eq 6
      expect(cell(cells, cycling, male)).to have_attributes(count: 20, lift: 2.0, idea_ids: match_array(cycling_ideas.map(&:id)))
      expect(cell(cells, cycling, male)).to be_significant
      expect(cell(cells, cycling, female)).to have_attributes(count: 0, lift: 0, idea_ids: [])
      expect(cell(cells, cycling, female)).to be_significant
      expect(cell(cells, safety, female)).to have_attributes(count: 20, lift: 2.0)
    end

    it 'counts the likes of the people with each answer' do
      create_list(:reaction, 1, reactable: cycling_ideas.first, user: women.first)
      cells = service.heatmap(unit: 'likes', custom_field: gender)

      expect(cell(cells, cycling, female)).to have_attributes(count: 1, idea_ids: [cycling_ideas.first.id])
      expect(cell(cells, cycling, male).count).to eq 0
    end

    it 'counts each participant once per auto tag' do
      create(:comment, idea: cycling_ideas.first, author: women.first)
      create(:comment, idea: cycling_ideas.second, author: women.first)
      cells = service.heatmap(unit: 'participants', custom_field: gender)

      expect(cell(cells, cycling, female)).to have_attributes(
        count: 1,
        idea_ids: contain_exactly(cycling_ideas.first.id, cycling_ideas.second.id)
      )
      expect(cell(cells, cycling, male).count).to eq 20
    end

    it 'leaves out the ideas it is not given' do
      subset_service = described_class.new(phase, Idea.where(id: cycling_ideas.first))
      cells = subset_service.heatmap(unit: 'inputs', custom_field: gender)

      expect(cells.sum(&:count)).to eq 1
    end
  end

  describe '#findings' do
    it 'lists the cells that stand out and have a count, the most different first' do
      findings = service.findings

      expect(findings).to all(be_significant)
      expect(findings.map(&:count)).to all(be > 0)
      expect(findings.map { |finding| [finding.unit, finding.row, finding.column] }).to include(
        ['inputs', cycling, male],
        ['inputs', safety, female]
      )
      expect(findings.map { |finding| (1 - finding.lift).abs }).to eq(findings.map { |finding| (1 - finding.lift).abs }.sort.reverse)
    end

    it 'finds nothing without a main analysis' do
      other_phase = create(:single_phase_ideation_project).phases.first
      other_service = described_class.new(other_phase, Idea.where(project:))

      expect(other_service.tags).to eq []
      expect(other_service.findings).to eq []
    end
  end

  describe '#enough_participants?' do
    it 'needs 30 participants in the project' do
      allow_any_instance_of(ParticipantsService).to receive(:project_participants_count).and_return(29)
      expect(service.enough_participants?).to be false
    end
  end
end
