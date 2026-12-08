# frozen_string_literal: true

require 'rails_helper'

describe Analysis::PhaseAutoInsightsPolicy do
  subject { described_class.new(user, phase) }

  let(:project) { create(:single_phase_ideation_project) }
  let(:phase) { project.phases.first }

  before do
    SettingsService.new.activate_feature!('analysis')
    SettingsService.new.activate_feature!('auto_insights')
  end

  context 'for a moderator of the project' do
    let(:user) { create(:project_moderator, projects: [project]) }

    it { is_expected.to permit(:show) }
    it { is_expected.to permit(:heatmap) }

    context 'when auto-insights are off' do
      before { SettingsService.new.deactivate_feature!('auto_insights') }

      it { is_expected.not_to permit(:show) }
      it { is_expected.not_to permit(:heatmap) }
    end
  end

  context 'for a moderator of another project' do
    let(:user) { create(:project_moderator) }

    it { is_expected.not_to permit(:show) }
  end

  context 'for a resident' do
    let(:user) { create(:user) }

    it { is_expected.not_to permit(:show) }
  end

  context 'for a visitor' do
    let(:user) { nil }

    it { is_expected.not_to permit(:show) }
  end
end
