# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Analysis::PhaseQuestionPolicy do
  subject { described_class.new(user, phase) }

  let(:project) { create(:single_phase_ideation_project) }
  let(:phase) { project.phases.first }

  before do
    SettingsService.new.activate_feature!('analysis')
    SettingsService.new.activate_feature!('ask_a_question')
  end

  context 'for a moderator of the project' do
    let(:user) { create(:project_moderator, projects: [project]) }

    it { is_expected.to permit(:index) }
    it { is_expected.to permit(:show) }
    it { is_expected.to permit(:create) }
    it { is_expected.to permit(:update) }
    it { is_expected.to permit(:regenerate) }
    it { is_expected.to permit(:pre_check) }

    context 'when AI analysis is off' do
      # AI questions need AI analysis, so they go off with it.
      before do
        SettingsService.new.deactivate_feature!('ask_a_question')
        SettingsService.new.deactivate_feature!('analysis')
      end

      it { is_expected.not_to permit(:index) }
      it { is_expected.not_to permit(:create) }
    end

    context 'when AI questions are off' do
      before { SettingsService.new.deactivate_feature!('ask_a_question') }

      it { is_expected.not_to permit(:index) }
      it { is_expected.not_to permit(:create) }
      it { is_expected.not_to permit(:regenerate) }
      it { is_expected.not_to permit(:pre_check) }
    end
  end

  context 'for an admin' do
    let(:user) { create(:admin) }

    it { is_expected.to permit(:create) }
  end

  context 'for a moderator of another project' do
    let(:user) { create(:project_moderator) }

    it { is_expected.not_to permit(:index) }
    it { is_expected.not_to permit(:show) }
    it { is_expected.not_to permit(:create) }
    it { is_expected.not_to permit(:update) }
    it { is_expected.not_to permit(:regenerate) }
    it { is_expected.not_to permit(:pre_check) }
  end

  context 'for a resident' do
    let(:user) { create(:user) }

    it { is_expected.not_to permit(:index) }
    it { is_expected.not_to permit(:create) }
  end

  context 'for a visitor' do
    let(:user) { nil }

    it { is_expected.not_to permit(:index) }
    it { is_expected.not_to permit(:create) }
  end
end
