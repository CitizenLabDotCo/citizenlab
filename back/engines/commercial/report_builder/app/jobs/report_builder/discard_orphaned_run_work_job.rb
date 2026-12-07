# frozen_string_literal: true

module ReportBuilder
  # Clears up after a run that will never finish: the charts it wrote that no report
  # places, and the query snapshots taken while it checked them. A run that finishes
  # does this itself.
  class DiscardOrphanedRunWorkJob < ApplicationJob
    self.priority = 90 # pretty low priority (lowest is 100)

    # @param run_id [String] an id rather than the record: the run goes when its
    #   report is deleted, and there is nothing left to clear up then.
    def run(run_id)
      run_record = ::AIAssistant::Run.find_by(id: run_id)
      report = run_record&.conversation&.subject
      return unless report.is_a?(Report)

      Composition::UnplacedBlocks.discard_for(run_record, report)
      report.layout&.prune_query_snapshots
    end
  end
end
