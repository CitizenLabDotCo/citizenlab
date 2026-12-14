# frozen_string_literal: true

# This migration comes from report_builder (originally 20261202120000)

# Report jobs used to track against the phase or project a report was about; they now
# track against the report. A run still going when this ships would otherwise be
# invisible to the poll and to the guard against a second run, letting a second paid
# generation race the first onto the same layout.
#
# Finished trackers are left alone: with several reports possible there is no one
# right answer for which report an old phase-wide tracker belonged to.
class PointReportJobTrackersAtTheirReport < ActiveRecord::Migration[7.1]
  REPORT_JOBS = %w[
    ReportBuilder::GenerateReportJob
    ReportBuilder::ReviseReportJob
  ].freeze

  # strong_migrations cannot see into execute; these statements only rewrite rows.
  def up
    safety_assured do
      %w[Phase Project].each do |context_type|
        execute(<<~SQL.squish)
          UPDATE jobs_trackers AS t
          SET context_type = 'ReportBuilder::Report', context_id = r.id
          FROM report_builder_reports AS r
          WHERE t.completed_at IS NULL
            AND t.context_type = '#{context_type}'
            AND r.#{context_type.downcase}_id = t.context_id
            AND t.root_job_type IN (#{REPORT_JOBS.map { |j| "'#{j}'" }.join(', ')})
        SQL
      end
    end
  end

  def down
    safety_assured do
      execute(<<~SQL.squish)
        UPDATE jobs_trackers AS t
        SET context_type = CASE WHEN r.phase_id IS NULL THEN 'Project' ELSE 'Phase' END,
            context_id = COALESCE(r.phase_id, r.project_id)
        FROM report_builder_reports AS r
        WHERE t.completed_at IS NULL
          AND t.context_type = 'ReportBuilder::Report'
          AND r.id = t.context_id
          AND t.root_job_type IN (#{REPORT_JOBS.map { |j| "'#{j}'" }.join(', ')})
      SQL
    end
  end
end
