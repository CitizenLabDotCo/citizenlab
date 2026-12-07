# frozen_string_literal: true

module ReportBuilder
  module Composition
    # Which of the charts a run wrote may be deleted, in one place.
    #
    # A run often authors a chart it then improves on, and a run that dies leaves
    # charts nobody placed. Only what a layout points at is part of a report; the rest
    # would sit in the block library forever. Nothing else deletes a block.
    module UnplacedBlocks
      module_function

      # @param candidates [Array<String>] ids of blocks the caller's run wrote.
      # @param layouts [Array<Hash, nil>] craftjs graphs. A block any of them places
      #   is kept.
      def discard(candidates, layouts:)
        placed = layouts.flat_map { |layout| block_ids_in(layout) }
        ContentBuilder::CustomBlock.where(id: candidates - placed).destroy_all
      end

      # For a run that ended without clearing up after itself: its job expired, or it
      # was given up on. Does nothing for a run whose work was saved. Its charts may
      # be in the report by now, and in copies of it, which place the same block ids.
      def discard_for(run, report)
        return if run.applied?

        discard(written_only_by(run), layouts: [report.layout&.craftjs_json])
      end

      # The blocks this run created. A block it only edited was written by an earlier
      # run too, and belongs to whatever report that run was for.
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
