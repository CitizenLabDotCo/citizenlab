module ReportBuilder
  class Queries::Analytics::ReactionsByTime < Queries::Analytics::Base
    def run_query(
      start_at: nil,
      end_at: nil,
      project_id: nil,
      resolution: nil,
      exclude_admins_and_moderators: false,
      **_other_props
    )
      reactions = Analytics::FactParticipation
        .left_joins(:dimension_date_created, :dimension_type)
        .where(date_condition(:dimension_date_created, start_at, end_at))
        .where(project_condition(:dimension_project_id, project_id))
        .where(dimension_type: { name: 'reaction', parent: 'idea' })
      reactions = without_admins_and_moderators(reactions, exclude_admins_and_moderators)

      date_group = "dimension_date_created.#{interval(resolution)}"

      time_series = pluck_rows(
        with_dimensions(reactions, :dimension_date_created).group(date_group),
        date_group => nil,
        'first_dimension_date_created_date' => '(array_agg(dimension_date_created.date))[1]',
        'sum_likes_count' => 'SUM(likes_count)',
        'sum_dislikes_count' => 'SUM(dislikes_count)'
      )
      total = pluck_rows(reactions, 'sum_reactions_count' => 'SUM(reactions_count)')

      [time_series, total]
    end

    protected

    def query(start_at: nil, end_at: nil, project_id: nil, resolution: nil, **_other_props)
      time_series_query = {
        fact: 'participation',
        filters: {
          **date_filter('dimension_date_created', start_at, end_at),
          **project_filter('dimension_project_id', project_id),
          'dimension_type.name': 'reaction',
          'dimension_type.parent': 'idea'
        },
        groups: "dimension_date_created.#{interval(resolution)}",
        aggregations: {
          'dimension_date_created.date': 'first',
          likes_count: 'sum',
          dislikes_count: 'sum'
        }
      }

      posts_by_time_total = {
        fact: 'participation',
        filters: {
          **date_filter('dimension_date_created', start_at, end_at),
          **project_filter('dimension_project_id', project_id),
          'dimension_type.name': 'reaction',
          'dimension_type.parent': 'idea'
        },
        aggregations: {
          reactions_count: 'sum'
        }
      }

      [time_series_query, posts_by_time_total]
    end
  end
end
