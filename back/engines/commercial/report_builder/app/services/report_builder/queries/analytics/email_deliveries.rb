module ReportBuilder
  class Queries::Analytics::EmailDeliveries < Queries::Analytics::Base
    def run_query(
      start_at: nil,
      end_at: nil,
      project_id: nil,
      resolution: nil,
      phase_id: nil,
      exclude_admins_and_moderators: false,
      **_other_props
    )
      refuse_unfiltered_ids!(phase_id)

      deliveries = Analytics::FactEmailDelivery
        .left_joins(:dimension_date_sent, :dimension_project)
        .where(date_condition(:dimension_date_sent, start_at, end_at))
        .where(project_condition('dimension_project.id', project_id))
      deliveries = without_admins_and_moderators(deliveries, exclude_admins_and_moderators)

      date_group = "dimension_date_sent.#{interval(resolution)}"
      counts = { 'count' => 'COUNT(*)', 'count_campaign_id' => 'COUNT(DISTINCT campaign_id)' }

      [
        pluck_rows(deliveries, 'count' => 'COUNT(*)'),
        pluck_rows(deliveries.where(automated: false), counts),
        pluck_rows(deliveries.where(automated: true), counts),
        pluck_rows(
          with_dimensions(deliveries, :dimension_date_sent).group(date_group, :automated),
          date_group => nil,
          'automated' => nil,
          'count' => 'COUNT(*)',
          "first_#{date_group.tr('.', '_')}" => "(array_agg(#{date_group}))[1]"
        )
      ]
    end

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
