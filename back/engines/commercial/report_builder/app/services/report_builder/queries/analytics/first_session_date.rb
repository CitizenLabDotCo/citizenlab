module ReportBuilder
  class Queries::Analytics::FirstSessionDate < Queries::Analytics::Base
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
