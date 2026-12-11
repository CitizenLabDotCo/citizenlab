# frozen_string_literal: true

module ReportBuilder
  # Repairs one chart block of a report after a data refresh found that the
  # block's query no longer runs.
  #
  # The report's layout is saved pinning the repaired version. An editor that was
  # open meanwhile still holds the old pin, so it has to be reloaded.
  class RepairBlockJob < ApplicationJob
    # Holds a worker for up to a few model calls and renders. See GenerateReportJob.
    self.priority = 60

    # A retry would fail the same way and pay for the model again. The chart keeps
    # its stored data.
    perform_retries false

    # How long a chart that could not be repaired is left alone. A repair pays for
    # model calls, and without this every refresh would start another one.
    ONCE_PER = 1.hour

    # Enqueues the job, unless it was enqueued for the same version of the same
    # report in the last ONCE_PER.
    def self.perform_once(report, version, failure:, author:)
      return unless Rails.cache.write(once_key(report, version), true, unless_exist: true, expires_in: ONCE_PER)

      perform_later(report, version, failure: failure, author: author)
    end

    def self.once_key(report, version)
      "report_builder/repair_block/#{report.id}/#{version.id}"
    end

    # @param version [ContentBuilder::CustomBlockVersion] the broken version the
    #   report renders.
    # @param failure [String] the error to fix, as it was reported.
    # @param author [User] who refreshed. Queries and renders run as them.
    def run(report, version, failure:, author:)
      # Already repaired, or removed from the report, while the job was queued.
      return unless report.layout&.placed_version_ids&.include?(version.id)

      repaired = Composition::BlockRepairer.new(version, report: report, author: author).repair(failure)
      return if repaired.nil?

      Composition::BlockRepairer.pin(report, version, repaired, author: author)
      # An editor that was open meanwhile can save the old pin back, and the chart
      # then needs this repair again.
      Rails.cache.delete(self.class.once_key(report, version))
    rescue StandardError
      # The repair was not tried to the end, so the next refresh may start another.
      Rails.cache.delete(self.class.once_key(report, version))
      raise
    end
  end
end
