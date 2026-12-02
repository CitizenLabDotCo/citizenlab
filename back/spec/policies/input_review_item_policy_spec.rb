# frozen_string_literal: true

require 'rails_helper'

RSpec.describe InputReviewItemPolicy do
  subject { described_class.new(user, item) }

  let(:scope) { described_class::Scope.new(user, InputReviewItem) }
  let!(:item) { create(:input_review_item) }
  let(:project) { item.phase.project }

  context 'for a moderator of the project' do
    let(:user) { create(:project_moderator, projects: [project]) }

    it { is_expected.to permit(:index) }
    it { is_expected.to permit(:show) }
    it { is_expected.to permit(:create) }
    it { is_expected.to permit(:rerun) }
    it { is_expected.to permit(:approve) }
    it { is_expected.to permit(:reject) }
    it { expect(scope.resolve).to eq [item] }
  end

  context 'for an admin' do
    let(:user) { create(:admin) }

    it { is_expected.to permit(:show) }
    it { is_expected.to permit(:approve) }
    it { expect(scope.resolve).to eq [item] }
  end

  context 'for a moderator of another project' do
    let(:user) { create(:project_moderator) }

    it { is_expected.not_to permit(:index) }
    it { is_expected.not_to permit(:show) }
    it { is_expected.not_to permit(:approve) }
    it { expect(scope.resolve).to be_empty }
  end

  context 'for a resident' do
    let(:user) { create(:user) }

    it { is_expected.not_to permit(:show) }
    it { is_expected.not_to permit(:create) }
    it { expect(scope.resolve).to be_empty }
  end

  context 'for a visitor' do
    let(:user) { nil }

    it { is_expected.not_to permit(:show) }
    it { expect(scope.resolve).to be_empty }
  end
end
