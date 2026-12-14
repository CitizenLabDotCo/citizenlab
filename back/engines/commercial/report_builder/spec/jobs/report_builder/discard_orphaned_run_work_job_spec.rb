# frozen_string_literal: true

require 'rails_helper'

RSpec.describe ReportBuilder::DiscardOrphanedRunWorkJob do
  let(:report) { create(:report) }
  let(:run) { create(:report_run, report: report, stopped_because: 'failed') }

  it 'is low priority' do
    expect(described_class.priority).to eq 90
  end

  it 'deletes the charts the run wrote and nobody placed' do
    block = create(:custom_block_version, run_id: run.id).custom_block

    described_class.perform_now(run.id)

    expect(ContentBuilder::CustomBlock.exists?(block.id)).to be false
  end

  # Checking a draft chart during a run stores what its query returned.
  it 'deletes the query snapshots of charts the report does not place' do
    create(:query_snapshot, layout: report.layout)

    expect { described_class.perform_now(run.id) }
      .to change { report.layout.query_snapshots.count }.from(1).to(0)
  end

  it 'does nothing for a run that is gone, as when its report was deleted' do
    expect { described_class.perform_now(SecureRandom.uuid) }.not_to raise_error
  end
end
