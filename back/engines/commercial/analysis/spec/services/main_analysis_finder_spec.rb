# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Analysis::MainAnalysisFinder do
  subject(:finder) { described_class.new(phase) }

  let(:user) { create(:admin) }

  context 'for an ideation phase' do
    let(:project) { create(:single_phase_ideation_project) }
    let(:phase) { project.phases.first }

    it "finds the project's analysis" do
      analysis = Analysis::Analysis.create!(project:, additional_custom_field_ids: [create(:custom_field, :for_custom_form).id])

      expect(finder.find).to eq analysis
    end

    it "creates the project's analysis as the AI analysis screens do" do
      analysis = finder.find_or_create(user)

      expect(analysis).to have_attributes(project:, phase: nil, main_custom_field: nil)
      expect(analysis.additional_custom_fields).not_to be_empty
      expect(analysis.tags.pluck(:tag_type)).to eq %w[onboarding_example onboarding_example]
    end
  end

  context 'for a survey phase' do
    let(:phase) { create(:native_survey_phase) }
    let(:form) { create(:custom_form, participation_context: phase) }
    let!(:comment_field) { create(:custom_field_text, resource: form) }

    it 'finds the analysis of the whole phase, not that of one question' do
      create(:survey_analysis, phase:, main_custom_field: comment_field)
      analysis = Analysis::Analysis.create!(phase:, additional_custom_field_ids: [comment_field.id])

      expect(finder.find).to eq analysis
    end

    it "creates the phase's analysis on its written questions" do
      analysis = finder.find_or_create(user)

      expect(analysis).to have_attributes(phase:, project: nil, main_custom_field: nil)
      expect(analysis.additional_custom_fields).to eq [comment_field]
    end

    it 'returns nil when no question can be analysed' do
      comment_field.destroy!

      expect(finder.find_or_create(user)).to be_nil
    end
  end
end
