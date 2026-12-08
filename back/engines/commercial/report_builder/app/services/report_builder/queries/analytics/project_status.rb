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

    protected

    def query(start_at: nil, end_at: nil, project_id: nil, phase_id: nil, **_other_props)
      refuse_unfiltered_ids!(phase_id)

      shared_filters = {
        **date_filter('dimension_date', start_at, end_at),
        **project_filter('dimension_project.id', project_id)
      }

      total = count_query(shared_filters)
      active = count_query({ status: 'published', **shared_filters })
      archived = count_query({ status: 'archived', **shared_filters })
      finished = count_query({ finished: true, **shared_filters })
      draft = count_query({ status: 'draft', finished: false, **shared_filters })

      # Within a date range, only the archived and finished counts are shown.
      return [archived, finished] if start_at.present? && end_at.present?

      [total, active, archived, finished, draft]
    end

    private

    def project_count(statuses)
      pluck_rows(statuses, 'count' => 'COUNT(*)')
    end

    def count_query(filters)
      {
        fact: 'project_status',
        aggregations: { all: 'count' },
        filters: filters.presence
      }.compact
    end
  end
end
