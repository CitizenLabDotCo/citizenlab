# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Analysis::PhaseAutoTags do
  subject(:auto_tags) { described_class.new(phase) }

  let(:project) { create(:single_phase_ideation_project) }
  let(:phase) { project.phases.first }

  context 'with a main analysis' do
    let!(:analysis) { Analysis::MainAnalysisFinder.new(phase).find_or_create(create(:admin)) }
    let!(:cycling) { create(:tag, analysis:, tag_type: 'nlp_topic', name: 'Cycling') }
    let!(:positive) { create(:tag, analysis:, tag_type: 'sentiment', name: 'Positive') }

    it 'is the analysis tags, in the order they were made, without the example tags' do
      expect(auto_tags.analysis).to eq analysis
      expect(auto_tags.tags).to eq [cycling, positive]
    end

    it 'leaves out the tags of an analysis of one question and the project tags' do
      create(:tag, analysis: create(:analysis, project:))
      create(:input_topic, project:)

      expect(auto_tags.tags).to eq [cycling, positive]
    end
  end

  context 'without a main analysis' do
    it 'has no tags' do
      expect(auto_tags.analysis).to be_nil
      expect(auto_tags.tags).to eq []
    end
  end
end
