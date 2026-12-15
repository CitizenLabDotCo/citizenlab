# frozen_string_literal: true

require 'rails_helper'

RSpec.describe ReportBuilder::Composition::BlockRepairer do
  subject(:repairer) { described_class.new(broken, report: report, author: author, chat: chat, checker: checker) }

  let(:author) { create(:admin) }
  let(:report) { create(:report, phase: create(:phase)) }
  let(:layout) { report.layout }
  let(:broken_sql) { 'SELECT status_name AS label, count(*) AS count FROM reporting_inputs GROUP BY status_name' }
  let(:fixed_sql) { 'SELECT status_label AS label, count(*) AS count FROM reporting_inputs GROUP BY status_label' }
  let(:source) do
    <<~TSX
      import { React, Text, useReportingData } from 'gv-sdk';

      const SQL = `#{broken_sql}`;

      export default function Block() {
        const { data } = useReportingData(SQL);
        return <Text>{data ? data.rows.length : 0}</Text>;
      }
    TSX
  end
  let(:block) { create(:custom_block) }
  let!(:broken) do
    create(:custom_block_version, custom_block: block, source: source, manifest: manifest_asking(broken_sql))
  end
  # A later version of the block that the report does not render.
  let!(:latest) { create(:custom_block_version, custom_block: block, source: source.sub('Text>', 'Title>')) }

  let(:chat) { instance_double(RubyLLM::Chat) }
  let(:checker) { instance_double(ReportBuilder::Composition::BlockChecker) }
  let(:asked) { [] }
  let(:rename) do
    [
      { 'find' => 'SELECT status_name AS label', 'replace' => 'SELECT status_label AS label' },
      { 'find' => 'GROUP BY status_name', 'replace' => 'GROUP BY status_label' }
    ]
  end

  before do
    SettingsService.new.activate_feature!('llm_reporting')
    allow(ENV).to receive(:fetch).and_call_original
    allow(ENV).to receive(:fetch).with('CUSTOM_BLOCK_RENDERER_SECRET', nil).and_return('test-secret')
    stub_request(:post, 'http://custom_block_renderer:3100/build').to_return(
      status: 200,
      body: {
        ok: true, bundle: 'export default function Repaired(){return null}',
        manifest: { 'queries' => [fixed_sql] }, diagnostics: [], toolchain: { 'sdk' => 'v1' }
      }.to_json,
      headers: { 'Content-Type' => 'application/json' }
    )
    allow(McpServer::ReportingQueryRunner).to receive(:validate!) { |sql, **| sql }
    allow(McpServer::ReportingQueryRunner).to receive(:run).and_return(result_with(%w[label count]))
    allow(checker).to receive(:block_target) { |**target| target }
    allow(checker).to receive(:check).and_return({ error: false, text: 'Everything checked out.', screenshot: nil })
    create(
      :query_snapshot,
      layout: layout, sql: broken_sql,
      data: { 'columns' => %w[label count], 'rows' => [{ 'label' => 'proposed', 'count' => 3 }], 'truncated' => false }
    )
  end

  def manifest_asking(query)
    attributes_for(:custom_block_version)[:manifest].merge('queries' => [query])
  end

  def result_with(columns, rows: [{ 'label' => 'proposed', 'count' => 3 }])
    McpServer::ReportingQueryRunner::Result.new(columns: columns, rows: rows, truncated: false)
  end

  # Stubs the model's successive answers. A Hash is sent as JSON.
  def answer_with(*answers)
    allow(chat).to receive(:ask) do |prompt|
      asked << prompt
      answer = answers.length > 1 ? answers.shift : answers.first
      instance_double(RubyLLM::Message, content: answer.is_a?(String) ? answer : answer.to_json)
    end
  end

  it 'saves the chart with the model\'s edits as a new version, once they build, run and draw' do
    answer_with({ 'edits' => rename })

    repaired = repairer.repair('column "status_name" does not exist')

    expect(repaired).to be_persisted
    expect(repaired).to have_attributes(custom_block_id: block.id, number: latest.number + 1)
    expect(repaired.source).to include('SELECT status_label AS label', 'GROUP BY status_label')
  end

  it 'edits the version the report places, not the latest of its block' do
    answer_with({ 'edits' => rename })

    repaired = repairer.repair('boom')

    expect(repaired.source).to include 'Text>'
    expect(repaired.source).not_to include 'Title>'
  end

  it 'leaves the broken version and later authoring as they were' do
    answer_with({ 'edits' => rename })

    expect { repairer.repair('boom') }
      .to not_change { broken.reload.attributes }
      .and(not_change { latest.reload.attributes })
  end

  it 'tells the model what went wrong, word for word, and shows it the source' do
    answer_with({ 'edits' => rename })
    repairer.repair('column "status_name" does not exist')

    expect(asked.first).to include('column "status_name" does not exist').and include(source.strip)
  end

  it 'reads an answer wrapped in a code fence' do
    answer_with("```json\n#{{ 'edits' => rename }.to_json}\n```")

    expect(repairer.repair('boom')).to be_present
  end

  # The render that follows reads it, and so does the report once it pins the repair.
  it 'keeps the answer to the repaired query for the layout' do
    answer_with({ 'edits' => rename })

    repairer.repair('boom')

    expect(layout.query_snapshots.pluck(:sql)).to contain_exactly(broken_sql, fixed_sql)
    expect(McpServer::ReportingQueryRunner).to have_received(:run).once
  end

  # Such a check may have failed before the chart broke.
  it 'takes a chart that runs but fails a check about how it looks' do
    answer_with({ 'edits' => rename })
    allow(checker).to receive(:check)
      .and_return({ error: true, broken: false, text: '1 check(s) failed: no_overflow', screenshot: nil })

    expect(repairer.repair('boom')).to be_present
    expect(asked.size).to eq 1
  end

  describe 'what counts as a repair' do
    def expect_no_repair
      expect(repairer.repair('boom')).to be_nil
      expect(block.versions.reload).to contain_exactly(broken, latest)
    end

    it 'is not edits that do not match the source' do
      answer_with({ 'edits' => [{ 'find' => 'no such passage', 'replace' => 'x' }] })

      expect_no_repair
      expect(asked.second).to include 'not in the source'
    end

    it 'is not a query that does not run' do
      answer_with({ 'edits' => rename })
      missing = ActiveRecord::StatementInvalid.new('column "status_label" does not exist')
      allow(missing).to receive(:cause).and_return(PG::UndefinedColumn.new('column "status_label" does not exist'))
      allow(McpServer::ReportingQueryRunner).to receive(:run).and_raise(missing)

      expect_no_repair
      expect(asked.second).to include 'column "status_label" does not exist'
      expect(checker).not_to have_received(:check)
    end

    it 'is not a query that returns other columns than the chart drew before' do
      answer_with({ 'edits' => rename })
      allow(McpServer::ReportingQueryRunner).to receive(:run).and_return(result_with(%w[status total]))

      expect_no_repair
      expect(asked.second).to include('status, total').and include('label, count')
    end

    it 'is not a query that returns nothing where the chart had data' do
      answer_with({ 'edits' => rename })
      allow(McpServer::ReportingQueryRunner).to receive(:run).and_return(result_with(%w[label count], rows: []))

      expect_no_repair
      expect(asked.second).to include 'returns no rows'
    end

    it 'is not a chart that fails to draw' do
      answer_with({ 'edits' => rename })
      allow(checker).to receive(:check)
        .and_return({ error: true, broken: true, text: '1 check(s) failed: mounted', screenshot: nil })

      expect_no_repair
      expect(asked.second).to include '1 check(s) failed: mounted'
    end

    it 'is not a chart that runs another number of queries' do
      answer_with({ 'edits' => rename })
      stub_request(:post, 'http://custom_block_renderer:3100/build').to_return(
        status: 200,
        body: {
          ok: true, bundle: 'export default function Repaired(){return null}',
          manifest: { 'queries' => [fixed_sql, 'SELECT 1 AS one'] }, diagnostics: [], toolchain: { 'sdk' => 'v1' }
        }.to_json,
        headers: { 'Content-Type' => 'application/json' }
      )

      expect_no_repair
      expect(asked.second).to include 'must go on running as many'
    end

    it 'is not an answer that cannot be read' do
      answer_with('I am not sure what to do here.')

      expect_no_repair
    end
  end

  it 'stops without asking the model again when the chart could not be rendered at all' do
    answer_with({ 'edits' => rename })
    allow(checker).to receive(:check)
      .and_return({ error: true, unavailable: true, text: 'nothing was checked', screenshot: nil })

    expect { repairer.repair('boom') }.to raise_error ReportBuilder::Composition::BlockChecker::Unavailable
    expect(asked.size).to eq 1
    expect(block.versions.reload).to contain_exactly(broken, latest)
  end

  it 'asks again with what failed, and takes a later answer that holds' do
    answer_with({ 'edits' => [{ 'find' => 'no such passage', 'replace' => 'x' }] }, { 'edits' => rename })

    expect(repairer.repair('boom')).to be_present
    expect(asked.size).to eq 2
  end

  it 'gives up after a few attempts' do
    answer_with({ 'edits' => [{ 'find' => 'no such passage', 'replace' => 'x' }] })

    expect(repairer.repair('boom')).to be_nil
    expect(asked.size).to eq described_class::MAX_ATTEMPTS
  end

  it 'changes nothing when the model says the chart cannot be repaired' do
    answer_with({ 'edits' => [], 'reason' => 'The data this chart needs is gone.' })

    expect(repairer.repair('boom')).to be_nil
    expect(asked.size).to eq 1
  end

  it 'stops without asking the model again when the renderer cannot build' do
    answer_with({ 'edits' => rename })
    stub_request(:post, 'http://custom_block_renderer:3100/build').to_timeout

    expect { repairer.repair('boom') }.to raise_error ReportBuilder::Composition::BlockChecker::Unavailable
    expect(asked.size).to eq 1
  end

  it 'stops without asking the model again when a query times out' do
    answer_with({ 'edits' => rename })
    timeout = ActiveRecord::QueryCanceled.new('canceling statement due to statement timeout')
    allow(timeout).to receive(:cause).and_return(PG::QueryCanceled.new('canceling statement due to statement timeout'))
    allow(McpServer::ReportingQueryRunner).to receive(:run).and_raise(timeout)

    expect { repairer.repair('boom') }.to raise_error ActiveRecord::QueryCanceled
    expect(asked.size).to eq 1
  end

  describe '.pin' do
    let(:repaired) { create(:custom_block_version, custom_block: block, manifest: manifest_asking(fixed_sql)) }

    before do
      layout.update_columns(craftjs_json: {
        'ROOT' => { 'type' => 'div', 'isCanvas' => true, 'nodes' => ['block1'] },
        'block1' => {
          'type' => { 'resolvedName' => 'CustomBlock' },
          'props' => { 'blockId' => block.id, 'version' => broken.number },
          'parent' => 'ROOT', 'nodes' => []
        }
      })
    end

    it 'saves the report pinning the repaired version, with the data of its query stored' do
      expect(described_class.pin(report, broken, repaired, author: author)).to be true

      expect(layout.reload.placed_version_ids).to eq [repaired.id]
      expect(layout.query_snapshots.pluck(:sql)).to eq [fixed_sql]
      expect(McpServer::ReportingQueryRunner).to have_received(:run)
        .with(fixed_sql, scope: McpServer::QueryScope.new(project_ids: [report.phase.project_id]))
    end

    it 'leaves a report that no longer places the broken version as it is' do
      layout.update_columns(craftjs_json: { 'ROOT' => { 'type' => 'div', 'isCanvas' => true, 'nodes' => [] } })

      expect(described_class.pin(report, broken, repaired, author: author)).to be false
      expect(report.edits).to be_empty
    end
  end

  it 'leaves nothing behind when the provider fails' do
    allow(chat).to receive(:ask).and_raise(StandardError, 'down')

    expect { repairer.repair('boom') }.to raise_error(StandardError, 'down')
    expect(block.versions.reload).to contain_exactly(broken, latest)
  end
end
