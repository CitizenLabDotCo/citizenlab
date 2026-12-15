# frozen_string_literal: true

require 'rails_helper'

describe ReportBuilder::Composition::UnplacedBlocks do
  def placing(*blocks)
    blocks.each_with_index.to_h do |block, index|
      ["chartnode#{index}", { 'type' => { 'resolvedName' => 'CustomBlock' }, 'props' => { 'blockId' => block.id } }]
    end
  end

  describe '.discard' do
    it 'deletes the candidates no layout places, and nothing else' do
      placed, unplaced, bystander = create_list(:custom_block, 3)

      described_class.discard([placed.id, unplaced.id], layouts: [placing(placed), nil, {}])

      expect(ContentBuilder::CustomBlock.all).to contain_exactly(placed, bystander)
    end
  end

  describe '.discard_for' do
    let(:report) { create(:report) }
    let(:run) { create(:report_run, report: report, stopped_because: 'failed') }

    def block_written_by(*runs)
      create(:custom_block).tap do |block|
        runs.each { |run| create(:custom_block_version, custom_block: block, run_id: run&.id) }
      end
    end

    it 'deletes the charts the run wrote' do
      block = block_written_by(run)

      described_class.discard_for(run, report)

      expect(ContentBuilder::CustomBlock.exists?(block.id)).to be false
    end

    it 'keeps a chart the report places' do
      block = block_written_by(run)
      report.layout.update!(craftjs_json: placing(block))

      described_class.discard_for(run, report)

      expect(ContentBuilder::CustomBlock.exists?(block.id)).to be true
    end

    # A copy of the report places the same block ids, and so may any report the
    # earlier run was for.
    it 'keeps a chart the run only edited, and one somebody made by hand' do
      edited = block_written_by(create(:report_run, report: report), run)
      by_hand = block_written_by(nil)

      described_class.discard_for(run, report)

      expect(ContentBuilder::CustomBlock.all).to contain_exactly(edited, by_hand)
    end

    it 'leaves a run alone whose work was saved' do
      block = block_written_by(run)
      run.update!(applied_at: Time.current)

      described_class.discard_for(run, report)

      expect(ContentBuilder::CustomBlock.exists?(block.id)).to be true
    end
  end
end
