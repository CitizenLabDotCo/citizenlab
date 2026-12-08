module ReportBuilder
  class Queries::Analytics::ProjectStatus < Queries::Analytics::Base
    def run_query(start_at: nil, end_at: nil, project_id: nil, phase_id: nil, **_other_props)
      refuse_unfiltered_ids!(phase_id)

      statuses = Analytics::FactProjectStatus
        .left_joins(:dimension_date, :dimension_project)
        .where(date_condition(:dimension_date, start_at, end_at))
        .where(project_condition('dimension_project.id', project_id))

      archived = project_count(statuses.where(status: 'archived'))
      finished = project_count(statuses.where(finished: true))

      # Within a date range, only the archived and finished counts are shown.
      return [archived, finished] if start_at.present? && end_at.present?

      [
        project_count(statuses),
        project_count(statuses.where(status: 'published')),
        archived,
        finished,
        project_count(statuses.where(status: 'draft', finished: false))
      ]
    end

    private

    def project_count(statuses)
      pluck_rows(statuses, 'count' => 'COUNT(*)')
    end
  end
end
