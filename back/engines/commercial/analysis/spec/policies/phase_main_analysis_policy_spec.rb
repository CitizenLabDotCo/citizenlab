# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Analysis::PhaseMainAnalysisPolicy do
  subject { described_class.new(user, phase) }

  let(:project) { create(:single_phase_ideation_project) }
  let(:phase) { project.phases.first }

  context 'for a moderator of the project' do
    let(:user) { create(:project_moderator, projects: [project]) }

    it { is_expected.to permit(:show) }
    it { is_expected.to permit(:create) }
  end

  context 'for an admin' do
    let(:user) { create(:admin) }

    it { is_expected.to permit(:show) }
    it { is_expected.to permit(:create) }
  end

  context 'for a moderator of another project' do
    let(:user) { create(:project_moderator) }

    it { is_expected.not_to permit(:show) }
    it { is_expected.not_to permit(:create) }
  end

  context 'for a resident' do
    let(:user) { create(:user) }

    it { is_expected.not_to permit(:show) }
    it { is_expected.not_to permit(:create) }
  end

  context 'for a visitor' do
    let(:user) { nil }

    it { is_expected.not_to permit(:show) }
    it { is_expected.not_to permit(:create) }
  end

  context 'for a blocked moderator of the project' do
    let(:user) { create(:project_moderator, projects: [project], block_start_at: Time.zone.now, block_end_at: 1.day.from_now) }

    it { is_expected.not_to permit(:show) }
  end
end
