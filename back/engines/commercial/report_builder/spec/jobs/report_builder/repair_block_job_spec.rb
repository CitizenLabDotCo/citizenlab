# frozen_string_literal: true

require 'rails_helper'

RSpec.describe ReportBuilder::RepairBlockJob do
  subject(:perform) { described_class.perform_now(report, pinned, failure: 'column "week" does not exist', author: author) }

  let(:author) { create(:admin) }
  let(:report) { create(:report, phase: create(:phase)) }
  let(:layout) { report.layout }
  let(:pinned) { create(:custom_block_version) }
  let(:repaired_sql) { 'SELECT count(*) AS inputs FROM reporting_inputs' }
  let(:repaired) do
    create(
      :custom_block_version,
      custom_block: pinned.custom_block, manifest: pinned.manifest.merge('queries' => [repaired_sql])
    )
  end
  let(:repairer) { instance_double(ReportBuilder::Composition::BlockRepairer, repair: repaired) }

  before do
    SettingsService.new.activate_feature!('llm_reporting')
    layout.update_columns(craftjs_json: {
      'ROOT' => { 'type' => 'div', 'isCanvas' => true, 'nodes' => ['block1'] },
      'block1' => {
        'type' => { 'resolvedName' => 'CustomBlock' },
        'props' => { 'blockId' => pinned.custom_block_id, 'version' => pinned.number },
        'parent' => 'ROOT', 'nodes' => []
      }
    })
    allow(ReportBuilder::Composition::BlockRepairer).to receive(:new).and_return(repairer)
    # The repairer stores the answers of every candidate it tries.
    create(:query_snapshot, layout: layout, sql: repaired_sql)
    create(:query_snapshot, layout: layout, sql: 'SELECT 1 AS rejected')
  end

  it 'saves the report pinning the repaired version' do
    perform

    expect(layout.reload.placed_version_ids).to eq [repaired.id]
  end

  it 'repairs the version it was given, as the user who refreshed' do
    perform

    expect(ReportBuilder::Composition::BlockRepairer).to have_received(:new).with(pinned, report: report, author: author)
    expect(repairer).to have_received(:repair).with('column "week" does not exist')
  end

  it 'keeps the stored answers of the repaired chart only' do
    perform

    expect(layout.query_snapshots.pluck(:sql)).to eq [repaired_sql]
  end

  it 'shows in the history of the report as an edit by AI' do
    perform

    expect(report.edits.sole).to have_attributes(source: 'ai', kind: 'content', user: author)
  end

  it 'fails when the report cannot be saved' do
    allow(ReportBuilder::ReportSaver).to receive(:new)
      .and_return(instance_double(ReportBuilder::ReportSaver, save: false))

    expect { perform }.to raise_error ActiveRecord::RecordInvalid
  end

  context 'when the chart could not be repaired' do
    before { allow(repairer).to receive(:repair).and_return(nil) }

    it 'leaves the layout as it was' do
      expect { perform }.not_to(change { layout.reload.attributes.slice('craftjs_json', 'updated_at') })
    end
  end

  context 'when the chart is no longer in the report' do
    before { layout.update_columns(craftjs_json: { 'ROOT' => { 'type' => 'div', 'isCanvas' => true, 'nodes' => [] } }) }

    it 'does nothing' do
      perform

      expect(ReportBuilder::Composition::BlockRepairer).not_to have_received(:new)
    end
  end

  context 'when the chart is taken out of the report while it is being repaired' do
    before do
      allow(repairer).to receive(:repair) do
        layout.update_columns(craftjs_json: { 'ROOT' => { 'type' => 'div', 'isCanvas' => true, 'nodes' => [] } })
        repaired
      end
    end

    it 'does not put it back' do
      perform

      expect(layout.reload.placed_version_ids).to be_empty
    end
  end

  describe '.perform_once' do
    def request_repair
      described_class.perform_once(report, pinned, failure: 'boom', author: author)
    end

    it 'enqueues one repair of the same broken version, however often it is asked for' do
      expect { 3.times { request_repair } }.to have_enqueued_job(described_class).once
    end

    it 'enqueues another one after a repair that could not be tried to the end' do
      request_repair
      allow(repairer).to receive(:repair).and_raise(ReportBuilder::Composition::BlockChecker::Unavailable, 'down')
      expect { perform }.to raise_error ReportBuilder::Composition::BlockChecker::Unavailable

      expect { request_repair }.to have_enqueued_job(described_class).once
    end

    # An editor that was open during the repair can save the broken pin back.
    it 'enqueues another one after a repair that was put in place' do
      request_repair
      perform

      expect { request_repair }.to have_enqueued_job(described_class).once
    end

    it 'enqueues another one an hour later' do
      request_repair

      travel_to(61.minutes.from_now) do
        expect { request_repair }.to have_enqueued_job(described_class).once
      end
    end
  end
end
