# frozen_string_literal: true

require 'rails_helper'

RSpec.describe ReportBuilder::Composition::SdkUpgrade do
  subject(:upgrade) { described_class.new(reporter: reporter, execute: execute) }

  let(:reporter) { ScriptReporter.new }
  let(:execute) { true }
  let!(:admin) { create(:admin) }

  let(:legend_source) { "import { Legend } from 'gv-sdk';\nexport default function Block() { return <Legend />; }\n" }
  let(:broken) { create(:custom_block_version, source: legend_source, bundle: 'broken-bundle') }
  let(:untouched) { create(:custom_block_version, bundle: 'other-bundle') }
  let(:report) { report_placing(broken, untouched) }
  let(:copy) { report_placing(broken) }
  let(:repaired) { create(:custom_block_version, custom_block: broken.custom_block, bundle: 'fixed-bundle') }

  let(:builder) { instance_double(ContentBuilder::CustomBlocks::BlockBuilder) }
  let(:repairer) { instance_double(ReportBuilder::Composition::BlockRepairer, repair: repaired) }
  let(:built) { [] }

  before do
    SettingsService.new.activate_feature!('llm_reporting')
    allow(ContentBuilder::CustomBlocks::BlockBuilder).to receive(:new).and_return(builder)
    allow(ReportBuilder::Composition::BlockRepairer).to receive(:new).and_return(repairer)
    # Only the source that imports Legend no longer builds.
    allow(builder).to receive(:call) do |source:, **|
      built << source
      diagnostic = ContentBuilder::CustomBlocks::BlockBuilder::Diagnostic.new(
        kind: 'type', line: 1, column: 10, message: "Module 'gv-sdk' has no exported member 'Legend'.", rule: nil
      )
      ContentBuilder::CustomBlocks::BlockBuilder::Result.new(
        succeeded: source != legend_source, bundle: nil, manifest: {},
        diagnostics: source == legend_source ? [diagnostic] : [], toolchain: {}
      )
    end
    allow(McpServer::ReportingQueryRunner).to receive(:run).and_return(
      McpServer::ReportingQueryRunner::Result.new(columns: ['contributions'], rows: [{ 'contributions' => 1 }], truncated: false)
    )
    report
    copy
  end

  def report_placing(*versions)
    create(:report, phase: create(:phase)).tap do |placing|
      nodes = versions.each_with_index.to_h do |version, index|
        ["block#{index}", {
          'type' => { 'resolvedName' => 'CustomBlock' },
          'props' => { 'blockId' => version.custom_block_id, 'version' => version.number },
          'parent' => 'ROOT', 'nodes' => []
        }]
      end
      placing.layout.update_columns(
        craftjs_json: { 'ROOT' => { 'type' => 'div', 'isCanvas' => true, 'nodes' => nodes.keys } }.merge(nodes)
      )
    end
  end

  it 'builds each placed version once, however many reports place it' do
    create(:custom_block_version, source: legend_source)

    upgrade.call

    expect(built).to contain_exactly(broken.source, untouched.source)
  end

  # Such a rule may have been added since the chart was written.
  it 'leaves alone a chart that runs but breaks a rule about how blocks are written' do
    allow(builder).to receive(:call).and_return(
      ContentBuilder::CustomBlocks::BlockBuilder::Result.new(
        succeeded: false, bundle: nil, manifest: {}, toolchain: {},
        diagnostics: [ContentBuilder::CustomBlocks::BlockBuilder::Diagnostic.new(
          kind: 'lint', line: 2, column: 1, message: 'Text a reader sees must come from msg().', rule: 'translated-strings'
        )]
      )
    )

    upgrade.call

    expect(repairer).not_to have_received(:repair)
    expect(reporter.changes).to be_empty
  end

  it 'repairs nothing when a chart could not be built at all, and says so' do
    allow(builder).to receive(:call)
      .and_raise(ContentBuilder::CustomBlocks::RendererClient::Unavailable, 'connection refused')

    upgrade.call

    expect(repairer).not_to have_received(:repair)
    expect(reporter.errors).to all(include(error: a_string_including('connection refused')))
    expect(reporter.errors.size).to eq 2
  end

  it 'repairs a broken chart once, with what the render found, and pins the fix in every report placing it' do
    upgrade.call

    expect(repairer).to have_received(:repair).with(a_string_including("no exported member 'Legend'")).once
    expect(report.layout.reload.placed_version_ids).to contain_exactly(repaired.id, untouched.id)
    expect(copy.layout.reload.placed_version_ids).to eq [repaired.id]
  end

  it 'tells the model what changed in the SDK, when it was given' do
    described_class.new(reporter: reporter, execute: true, note: 'Legend was renamed to Key').call

    expect(repairer).to have_received(:repair)
      .with(a_string_including("no exported member 'Legend'", 'Legend was renamed to Key'))
  end

  it 'stores, for each report, the data its repaired chart shows' do
    upgrade.call

    repaired.queries.each do |sql|
      expect(ContentBuilder::QuerySnapshot.where(sql: sql).pluck(:layout_id))
        .to include(report.layout.id, copy.layout.id)
    end
  end

  it 'still pins the fix in the other reports when one of them cannot take it' do
    failing = instance_double(ReportBuilder::ReportSaver)
    allow(failing).to receive(:save).and_raise(ActiveRecord::StatementInvalid, 'boom')
    allow(ReportBuilder::ReportSaver).to receive(:new).and_call_original
    allow(ReportBuilder::ReportSaver).to receive(:new).with(report, anything).and_return(failing)

    upgrade.call

    expect(report.layout.reload.placed_version_ids).to contain_exactly(broken.id, untouched.id)
    expect(copy.layout.reload.placed_version_ids).to eq [repaired.id]
    expect(reporter.errors.sole).to include(error: a_string_including('boom'))
  end

  it 'names every report it reached' do
    upgrade.call

    repaired_change, *repins = reporter.changes
    expect(repaired_change).to include(
      old_value: include(block_id: broken.custom_block_id, version: 1),
      new_value: { repaired: true }
    )
    expect(repaired_change[:context][:reports].pluck(:id)).to contain_exactly(report.id, copy.id)
    expect(repins.pluck(:new_value)).to eq [{ version: repaired.number }] * 2
    expect(reporter.errors).to be_empty
  end

  it 'finds nothing left to repair on a second run' do
    upgrade.call

    described_class.new(reporter: ScriptReporter.new, execute: true).call

    expect(repairer).to have_received(:repair).once
  end

  it 'lists for a person what could not be repaired' do
    allow(repairer).to receive(:repair).and_return(nil)

    upgrade.call

    expect(copy.layout.reload.placed_version_ids).to eq [broken.id]
    expect(reporter.errors.sole).to include(error: a_string_including('needs a person'))
  end

  context 'when it is a dry run' do
    let(:execute) { false }

    it 'lists what is broken and where, and repairs nothing' do
      upgrade.call

      expect(copy.layout.reload.placed_version_ids).to eq [broken.id]
      expect(repairer).not_to have_received(:repair)
      expect(reporter.changes.sole[:new_value]).to eq(repaired: false)
      expect(reporter.changes.sole[:context][:reports].pluck(:id)).to contain_exactly(report.id, copy.id)
      expect(reporter.errors).to be_empty
    end
  end

  context 'when the tenant has no active admin' do
    before { admin.destroy! }

    it 'builds nothing and says so' do
      upgrade.call

      expect(built).to be_empty
      expect(reporter.errors.sole).to include(error: 'no active admin to repair as')
    end
  end

  context 'when the feature is off' do
    before { SettingsService.new.deactivate_feature!('llm_reporting') }

    it 'does nothing' do
      upgrade.call

      expect(built).to be_empty
    end
  end
end
