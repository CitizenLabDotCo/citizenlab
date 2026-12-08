module ReportBuilder
  class Queries::Analytics::InputStatus < Queries::Analytics::Base
    protected

    def query(start_at: nil, end_at: nil, project_id: nil, phase_id: nil, **_other_props)
      refuse_unfiltered_ids!(phase_id)

      filters = {
        'dimension_type.name': 'idea',
        publication_status: 'published',
        **project_filter('dimension_project.id', project_id),
        **date_filter('dimension_date_created', start_at, end_at)
      }

      feedback = {
        fact: 'post',
        aggregations: {
          feedback_none: 'sum',
          feedback_official: 'sum',
          feedback_status_change: 'sum',
          feedback_time_taken: 'avg'
        },
        filters: filters
      }

      inputs_by_status = {
        fact: 'post',
        groups: 'dimension_status.id',
        aggregations: {
          all: 'count',
          'dimension_status.title_multiloc': 'first',
          'dimension_status.color': 'first'
        },
        filters: filters
      }

      [feedback, inputs_by_status]
    end
  end
end
