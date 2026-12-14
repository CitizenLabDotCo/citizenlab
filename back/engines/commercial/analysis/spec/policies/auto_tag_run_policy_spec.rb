# frozen_string_literal: true

require 'rails_helper'

describe Analysis::AutoTagRunPolicy do
  subject { described_class.new(user, run) }

  let(:project) { create(:single_phase_ideation_project) }
  let(:auto_tagging_method) { 'nlp_topic' }
  let(:run) { Analysis::AutoTagRun.new(phase: project.phases.first, background_task: Analysis::AutoTaggingTask.new(auto_tagging_method:)) }

  before do
    SettingsService.new.activate_feature!('analysis')
    SettingsService.new.activate_feature!('advanced_autotagging')
  end

  context 'for a moderator of the project' do
    let(:user) { create(:project_moderator, projects: [project]) }

    it { is_expected.to permit(:create) }
    it { is_expected.to permit(:show) }

    context 'when advanced auto-tagging is off' do
      before { SettingsService.new.deactivate_feature!('advanced_autotagging') }

      it { is_expected.not_to permit(:create) }
      it { is_expected.to permit(:show) }

      context 'by label' do
        let(:auto_tagging_method) { 'label_classification' }

        it { is_expected.not_to permit(:create) }
      end
    end

    context 'when AI analysis is off' do
      before do
        SettingsService.new.deactivate_feature!('advanced_autotagging')
        SettingsService.new.deactivate_feature!('analysis')
      end

      it { is_expected.not_to permit(:create) }
    end
  end

  context 'for an admin' do
    let(:user) { create(:admin) }

    it { is_expected.to permit(:create) }
    it { is_expected.to permit(:show) }
  end

  context 'for a moderator of another project' do
    let(:user) { create(:project_moderator) }

    it { is_expected.not_to permit(:create) }
    it { is_expected.not_to permit(:show) }
  end

  context 'for a resident' do
    let(:user) { create(:user) }

    it { is_expected.not_to permit(:create) }
    it { is_expected.not_to permit(:show) }
  end

  context 'for a visitor' do
    let(:user) { nil }

    it { is_expected.not_to permit(:create) }
    it { is_expected.not_to permit(:show) }
  end
end
