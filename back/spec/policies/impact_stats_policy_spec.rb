# frozen_string_literal: true

require 'rails_helper'

describe ImpactStatsPolicy do
  subject { described_class.new(user, :impact_stats) }

  context 'for a visitor' do
    let(:user) { nil }

    it { is_expected.to permit(:show) }
  end

  context 'for a resident' do
    let(:user) { create(:user) }

    it { is_expected.to permit(:show) }
  end

  context 'for an admin' do
    let(:user) { create(:admin) }

    it { is_expected.to permit(:show) }
  end
end
