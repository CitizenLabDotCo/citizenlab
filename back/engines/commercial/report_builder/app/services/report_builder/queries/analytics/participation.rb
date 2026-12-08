module ReportBuilder
  class Queries::Analytics::Participation < Queries::Analytics::Base
    def run_query(
      start_at: nil,
      end_at: nil,
      project_id: nil,
      resolution: nil,
      compare_start_at: nil,
      compare_end_at: nil,
      exclude_admins_and_moderators: false,
      **_other_props
    )
      inputs = Analytics::FactPost
        .left_joins(:dimension_type)
        .where(dimension_type: { name: %w[idea] }, publication_status: 'published')
      comments = Analytics::FactParticipation
        .left_joins(:dimension_type)
        .where(dimension_type: { name: 'comment', parent: %w[idea] })
      baskets = Analytics::FactParticipation
        .left_joins(:dimension_type)
        .where(dimension_type: { name: 'basket' })

      facts = [inputs, comments, baskets].map do |relation|
        without_admins_and_moderators(
          relation.where(project_condition(:dimension_project_id, project_id)),
          exclude_admins_and_moderators
        )
      end

      # The front end adds up the time series for the totals of the whole period.
      date_group = "dimension_date_created.#{interval(resolution)}"
      time_series = facts.map do |relation|
        pluck_rows(
          with_dimensions(in_period(relation, start_at, end_at), :dimension_date_created).group(date_group),
          date_group => nil,
          'count' => 'COUNT(*)',
          'first_dimension_date_created_date' => '(array_agg(dimension_date_created.date))[1]'
        )
      end
      return time_series unless compare_start_at.present? && compare_end_at.present?

      time_series + facts.map do |relation|
        pluck_rows(in_period(relation, compare_start_at, compare_end_at), 'count' => 'COUNT(*)')
      end
    end

    protected

    def query(
      start_at: nil,
      end_at: nil,
      project_id: nil,
      resolution: nil,
      compare_start_at: nil,
      compare_end_at: nil,
      **_other_props
    )
      # First, the time series
      inputs_time_series = {
        fact: 'post',
        filters: {
          **date_filter('dimension_date_created', start_at, end_at),
          **project_filter('dimension_project_id', project_id),
          'dimension_type.name': %w[idea],
          publication_status: 'published'
        },
        groups: "dimension_date_created.#{interval(resolution)}",
        aggregations: {
          all: 'count',
          'dimension_date_created.date': 'first'
        }
      }

      comments_time_series = {
        fact: 'participation',
        filters: {
          **date_filter('dimension_date_created', start_at, end_at),
          **project_filter('dimension_project_id', project_id),
          'dimension_type.name': 'comment',
          'dimension_type.parent': %w[idea]
        },
        groups: "dimension_date_created.#{interval(resolution)}",
        aggregations: {
          all: 'count',
          'dimension_date_created.date': 'first'
        }
      }

      baskets_time_series = {
        fact: 'participation',
        filters: {
          **date_filter('dimension_date_created', start_at, end_at),
          **project_filter('dimension_project_id', project_id),
          'dimension_type.name': 'basket'
        },
        groups: "dimension_date_created.#{interval(resolution)}",
        aggregations: {
          all: 'count',
          'dimension_date_created.date': 'first'
        }
      }

      queries = [
        inputs_time_series,
        comments_time_series,
        baskets_time_series
      ]

      # We will derive the totals of the whole period in the FE, based on the time series

      # Second, if necessary, the comparisons
      if compare_start_at.present? && compare_end_at.present?
        inputs_compared_period = {
          fact: 'post',
          filters: {
            **date_filter('dimension_date_created', compare_start_at, compare_end_at),
            **project_filter('dimension_project_id', project_id),
            'dimension_type.name': 'idea',
            publication_status: 'published'
          },
          aggregations: {
            all: 'count'
          }
        }

        comments_compared_period = {
          fact: 'participation',
          filters: {
            **date_filter('dimension_date_created', compare_start_at, compare_end_at),
            **project_filter('dimension_project_id', project_id),
            'dimension_type.name': 'comment',
            'dimension_type.parent': %w[idea]
          },
          aggregations: {
            all: 'count'
          }
        }

        baskets_compared_period = {
          fact: 'participation',
          filters: {
            **date_filter('dimension_date_created', compare_start_at, compare_end_at),
            **project_filter('dimension_project_id', project_id),
            'dimension_type.name': 'basket'
          },
          aggregations: {
            all: 'count'
          }
        }

        queries << inputs_compared_period
        queries << comments_compared_period
        queries << baskets_compared_period
      end

      queries
    end

    private

    def in_period(relation, from, to)
      relation
        .left_joins(:dimension_date_created)
        .where(date_condition(:dimension_date_created, from, to))
    end
  end
end
