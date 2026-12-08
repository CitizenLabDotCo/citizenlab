module ReportBuilder
  class Queries::Analytics::FirstSessionDate < Queries::Analytics::Base
    def run_query(project_id: nil, phase_id: nil, exclude_admins_and_moderators: false, **_other_props)
      refuse_unfiltered_ids!(project_id, phase_id)

      sessions = with_dimensions(Analytics::FactSession.all, :dimension_date_created)
      sessions = without_admins_and_moderators(sessions, exclude_admins_and_moderators)

      # One list of rows, not a list of lists.
      pluck_rows(
        sessions,
        'count' => 'COUNT(*)',
        'min_dimension_date_created_date' => 'MIN(dimension_date_created.date)'
      )
    end

    protected

    def query(project_id: nil, phase_id: nil, **_other_props)
      refuse_unfiltered_ids!(project_id, phase_id)

      # A single query, not a list: the result is one list of rows.
      {
        fact: 'session',
        aggregations: {
          all: 'count',
          'dimension_date_created.date': 'min'
        }
      }
    end
  end
end
