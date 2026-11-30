# frozen_string_literal: true

require 'rails_helper'

RSpec.describe ReportBuilder::Patches::Phase do
  let(:phase) { create(:phase) }

  it 'has its reports, oldest first, and takes them with it when it is deleted' do
    newer = create(:report, phase: phase, created_at: 1.day.ago)
    older = create(:report, phase: phase, created_at: 2.days.ago)

    expect(phase.reports).to eq [older, newer]
    expect { phase.destroy! }.to change(ReportBuilder::Report, :count).by(-2)
  end

  describe '#report' do
    it 'is nil without a report' do
      expect(phase.report).to be_nil
    end

    it 'is the first report made when none is visible' do
      create(:report, phase: phase, created_at: 1.day.ago)
      first = create(:report, phase: phase, created_at: 2.days.ago)

      expect(phase.report).to eq first
    end

    it 'is the visible report when there is one' do
      create(:report, phase: phase, created_at: 2.days.ago)
      visible = create(:report, :visible, phase: phase, created_at: 1.day.ago)

      expect(phase.report).to eq visible
    end
  end
end
