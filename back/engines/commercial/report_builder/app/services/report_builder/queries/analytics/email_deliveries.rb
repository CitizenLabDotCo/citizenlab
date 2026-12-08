module ReportBuilder
  class Queries::Analytics::EmailDeliveries < Queries::Analytics::Base
    protected

    def query(start_at: nil, end_at: nil, project_id: nil, resolution: nil, phase_id: nil, **_other_props)
      refuse_unfiltered_ids!(phase_id)

      shared_filters = {
        **date_filter('dimension_date_sent', start_at, end_at),
        **project_filter('dimension_project.id', project_id)
      }
      date_group = "dimension_date_sent.#{interval(resolution)}"

      total = count_query(shared_filters, { all: 'count' })
      custom = count_query({ automated: false, **shared_filters }, { all: 'count', campaign_id: 'count' })
      automated = count_query({ automated: true, **shared_filters }, { all: 'count', campaign_id: 'count' })
      time_series = {
        **count_query(shared_filters, { all: 'count', date_group => 'first' }),
        groups: [date_group, 'automated']
      }

      [total, custom, automated, time_series]
    end

    private

    def count_query(filters, aggregations)
      {
        fact: 'email_delivery',
        filters: filters.presence,
        aggregations: aggregations
      }.compact
    end
  end
end
