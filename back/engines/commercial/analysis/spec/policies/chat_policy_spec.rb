# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Analysis::ChatPolicy do
  subject { described_class.new(user, chat) }

  let(:scope) { described_class::Scope.new(user, Analysis::Chat).resolve }
  let(:project) { create(:single_phase_ideation_project) }
  let(:moderator) { create(:project_moderator, projects: [project]) }
  let(:chat) { create(:analysis_chat, phase: project.phases.first, user: moderator) }

  before do
    SettingsService.new.activate_feature!('analysis')
    SettingsService.new.activate_feature!('ask_a_question')
  end

  context 'for the manager who owns the chat' do
    let(:user) { moderator }

    it { is_expected.to permit(:update) }
    it { is_expected.to permit(:destroy) }
    it { is_expected.to permit(:restore) }
    it { expect(scope).to include(chat) }

    context 'when AI questions are off' do
      before { SettingsService.new.deactivate_feature!('ask_a_question') }

      it { is_expected.not_to permit(:update) }
      it { expect(scope).to be_empty }
    end

    context 'when they no longer manage the project' do
      before { moderator.delete_role('project_moderator', project_id: project.id).save! }

      it { is_expected.not_to permit(:update) }
      it { expect(scope).not_to include(chat) }
    end
  end

  context 'for an admin who does not own the chat' do
    let(:user) { create(:admin) }

    it { is_expected.not_to permit(:update) }
    it { is_expected.not_to permit(:destroy) }
    it { is_expected.not_to permit(:restore) }
    it { expect(scope).not_to include(chat) }
  end

  context 'for a visitor' do
    let(:user) { nil }

    it { is_expected.not_to permit(:update) }
    it { expect(scope).to be_empty }
  end
end
