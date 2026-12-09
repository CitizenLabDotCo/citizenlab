module ReportBuilder
  class Queries::Analytics::Events < Queries::Analytics::Base
    # The caller gives the date ranges of the upcoming and completed counts,
    # because "today" is the day in the browser's time zone.
    def run_query(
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

      # Within a date range, the upcoming count is not shown.
      with_upcoming = start_at.blank? || end_at.blank?

      [
        event_count(:dimension_date_created, start_at, end_at, project_id),
        (event_count(:dimension_date_start, upcoming_start_at, upcoming_end_at, project_id) if with_upcoming),
        event_count(:dimension_date_end, completed_start_at, completed_end_at, project_id)
      ].compact
    end

    private

    def event_count(date_dimension, from, to, project_id)
      events = Analytics::FactEvent
        .left_joins(date_dimension, :dimension_project)
        .where(date_condition(date_dimension, from, to))
        .where(project_condition('dimension_project.id', project_id))

      pluck_rows(events, 'count' => 'COUNT(*)')
    end
  end
end
