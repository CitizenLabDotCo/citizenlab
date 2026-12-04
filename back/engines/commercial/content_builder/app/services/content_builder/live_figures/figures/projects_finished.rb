# frozen_string_literal: true

module ContentBuilder
  module LiveFigures
    module Figures
      # Uses the definition of the "finished projects" lists visitors see
      # (ProjectsFinderService#finished_or_archived): archived, or published and either
      # the last phase has ended or the last phase has a visible report. Either way the
      # project needs at least one phase.
      #
      # The finder is not called because it always drops projects in draft folders, which
      # the set may hold. A spec keeps the two in step.
      module ProjectsFinished
        LAST_PHASE_AND_REPORT = <<~SQL.squish
          LEFT JOIN LATERAL (
            SELECT phases.id AS last_phase_id, phases.end_at AS last_phase_end_at
            FROM phases
            WHERE phases.project_id = projects.id
            ORDER BY phases.end_at DESC
            LIMIT 1
          ) AS last_phases ON true
          LEFT JOIN report_builder_reports AS reports ON reports.phase_id = last_phases.last_phase_id
        SQL

        def self.call(projects)
          finished(projects).distinct.count(:id)
        end

        def self.finished(projects)
          candidates = Project.where(id: projects).where(id: Phase.select(:project_id)).joins(LAST_PHASE_AND_REPORT)

          published = candidates
            .where(admin_publication: AdminPublication.published)
            .where(<<~SQL.squish, Time.zone.now)
              last_phases.last_phase_end_at <= ? OR (reports.id IS NOT NULL AND reports.visible = true)
            SQL
          archived = candidates.where(admin_publication: AdminPublication.archived)

          published.or(archived)
        end
      end
    end
  end
end
