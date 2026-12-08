module ReportBuilder
  class Queries::Analytics::Events < Queries::Analytics::Base
    protected

    # The caller gives the date ranges of the upcoming and completed counts,
    # because "today" is the day in the browser's time zone.
    def query(
      start_at: nil,
      end_at: nil,
      project_id: nil,
      phase_id: nil,
      upcoming_start_at: nil,
      upcoming_end_at: nil,
      completed_start_at: nil,
      completed_end_at: nil,
      **_other_props
    )
      refuse_unfiltered_ids!(phase_id)

      total = count_query('dimension_date_created', start_at, end_at, project_id)
      upcoming = count_query('dimension_date_start', upcoming_start_at, upcoming_end_at, project_id)
      completed = count_query('dimension_date_end', completed_start_at, completed_end_at, project_id)

      # Within a date range, the upcoming count is not shown.
      return [total, completed] if start_at.present? && end_at.present?

      [total, upcoming, completed]
    end

    private

    def count_query(date_dimension, from, to, project_id)
      filters = {
        **date_filter(date_dimension, from, to),
        **project_filter('dimension_project.id', project_id)
      }

      {
        fact: 'event',
        aggregations: { all: 'count' },
        filters: filters.presence
      }.compact
    end
  end
end
