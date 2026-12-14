# frozen_string_literal: true

module ReportBuilder
  module Composition
    # Deletes the charts a run wrote that no layout places. Nothing else deletes a
    # block, so without this they would stay in the block library forever.
    module UnplacedBlocks
      module_function

      # @param candidates [Array<String>] ids of blocks the caller's run wrote.
      # @param layouts [Array<Hash, nil>] a block any of these places is kept.
      def discard(candidates, layouts:)
        placed = layouts.flat_map { |layout| block_ids_in(layout) }
        ContentBuilder::CustomBlock.where(id: candidates - placed).destroy_all
      end

      # For a run that ended without clearing up. Skips a run whose work was saved:
      # its charts may be in the report, and in copies of it.
      def discard_for(run, report)
        return if run.applied?

        discard(written_only_by(run), layouts: [report.layout&.craftjs_json])
      end

      # The blocks this run created. One it only edited belongs to an earlier run.
      def written_only_by(run)
        versions = ContentBuilder::CustomBlockVersion
        touched = versions.where(run_id: run.id).distinct.pluck(:custom_block_id)
        touched - versions.where(custom_block_id: touched)
          .where('run_id IS DISTINCT FROM ?', run.id).distinct.pluck(:custom_block_id)
      end

      def block_ids_in(layout)
        return [] unless layout.is_a?(Hash)

        layout.values.filter_map { |node| node.is_a?(Hash) ? node.dig('props', 'blockId') : nil }
      end
    end
  end
end
