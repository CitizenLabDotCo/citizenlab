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

  # Without a second key, which of them is the first could vary between requests.
  it 'orders reports made at the same instant by id' do
    made_at = 1.day.ago
    ids = Array.new(4) { SecureRandom.uuid }.sort
    ids.reverse_each { |id| create(:report, id: id, phase: phase, created_at: made_at) }

    expect(phase.reports.ids).to eq ids
    expect(phase.report.id).to eq ids.first
  end

  describe '#report' do
    it 'is nil without a report' do
      expect(phase.report).to be_nil
    end

    it 'is the first report made' do
      create(:report, phase: phase, created_at: 1.day.ago)
      first = create(:report, phase: phase, created_at: 2.days.ago)

      expect(phase.report).to eq first
    end

    it 'stays the same when a report is hidden or made visible' do
      first = create(:report, :visible, phase: phase, created_at: 2.days.ago)
      later = create(:report, :visible, phase: phase, created_at: 1.day.ago)

      expect { first.update!(visible: false) }.not_to change { phase.reload.report }.from(first)
      expect { later.update!(visible: false) }.not_to change { phase.reload.report }.from(first)
    end

    it 'costs one query together with the list' do
      create_list(:report, 2, phase: phase)
      phase.reload

      expect { [phase.report, phase.report_ids] }.not_to exceed_query_limit(1)
    end
  end
end
