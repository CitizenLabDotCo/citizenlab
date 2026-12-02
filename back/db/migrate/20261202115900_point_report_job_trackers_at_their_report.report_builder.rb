# frozen_string_literal: true

# This migration comes from report_builder (originally 20261202120000)

# The report jobs used to track against the phase or the project a report was
# about; they now track against the report itself, because either can have
# several. A run that is still going when this ships would otherwise be invisible
# to the frontend's poll and to the guard that refuses a second run, which would
# let a second paid generation start and race the first onto the same layout.
#
# Only unfinished trackers are moved. A finished one is history, and with several
# reports now possible there is no longer one right answer for which report an old
# phase-wide tracker belonged to.
class PointReportJobTrackersAtTheirReport < ActiveRecord::Migration[7.1]
  REPORT_JOBS = %w[
    ReportBuilder::GenerateReportJob
    ReportBuilder::ReviseReportJob
  ].freeze

  # Rewriting rows this migration does not change the shape of; strong_migrations
  # cannot see into execute, so the assurance is given here.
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

  # The report knows the phase or project it was about, so the old context can be
  # worked out again from it.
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
