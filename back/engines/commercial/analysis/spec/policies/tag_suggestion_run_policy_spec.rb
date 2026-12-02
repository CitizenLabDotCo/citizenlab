# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Analysis::TagSuggestionRunPolicy do
  subject { described_class.new(user, run) }

  let(:project) { create(:single_phase_ideation_project) }
  let(:run) { Analysis::TagSuggestionRun.new(phase: project.phases.first, locale: 'en') }

  before { SettingsService.new.activate_feature!('analysis') }

  context 'for a moderator of the project' do
    let(:user) { create(:project_moderator, projects: [project]) }

    it { is_expected.to permit(:create) }
    it { is_expected.to permit(:show) }
    it { is_expected.to permit(:accept) }

    context 'when AI analysis is off' do
      before { SettingsService.new.deactivate_feature!('analysis') }

      it { is_expected.not_to permit(:create) }
    end
  end

  context 'for an admin' do
    let(:user) { create(:admin) }

    it { is_expected.to permit(:create) }
    it { is_expected.to permit(:accept) }
  end

  context 'for a moderator of another project' do
    let(:user) { create(:project_moderator) }

    it { is_expected.not_to permit(:create) }
    it { is_expected.not_to permit(:show) }
    it { is_expected.not_to permit(:accept) }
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
