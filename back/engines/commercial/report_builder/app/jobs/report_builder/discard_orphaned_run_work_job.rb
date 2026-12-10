# frozen_string_literal: true

module ReportBuilder
  # Deletes what a run that will never finish left behind: the charts no report
  # places, and the query snapshots of its checks.
  class DiscardOrphanedRunWorkJob < ApplicationJob
    self.priority = 90 # pretty low priority (lowest is 100)

    # @param run_id [String] not the record: the run is deleted with its report.
    def run(run_id)
      run_record = ::AIAssistant::Run.find_by(id: run_id)
      report = run_record&.conversation&.subject
      return unless report.is_a?(Report)

      Composition::UnplacedBlocks.discard_for(run_record, report)
      report.layout&.prune_query_snapshots
    end
  end
end
