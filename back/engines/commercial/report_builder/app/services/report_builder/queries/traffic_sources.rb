module ReportBuilder
  class Queries::TrafficSources < ReportBuilder::Queries::Base
    def run_query(
      start_at: nil,
      end_at: nil,
      project_id: nil,
      exclude_admins_and_moderators: false,
      **_other_props
    )
      visits_service = Insights::VisitsService.new(project_id, start_at:, end_at:, exclude_admins_and_moderators:)
      sessions = visits_service.filtered_sessions_query

      referrer_type_sql = Insights::TrafficSourceClassifier.referrer_type_sql

      sessions_per_referrer_type = sessions
        .select(
          'count(*) as count, ' \
          "#{referrer_type_sql} as referrer_type"
        )
        .group(:referrer_type)
        .each_with_object({}) do |row, obj|
          referrer_type = row['referrer_type']

          if referrer_type.present?
            count = row['count'].to_i
            obj[referrer_type] = count
          end
        end

      top_50_referrers = sessions

      Insights::TrafficSourceClassifier::SSO_REFERRERS.each do |sso_referrer|
        top_50_referrers = top_50_referrers.where.not("referrer IS NOT NULL AND starts_with(referrer, '#{sso_referrer}')")
      end

      top_50_referrers = top_50_referrers
        .select(
          'count(*) as visits, ' \
          'count(distinct(monthly_user_hash)) as visitors, ' \
          "#{referrer_type_sql} as referrer_type," \
          'referrer'
        )
        .group(:referrer)
        .order('visits DESC')
        .limit(50)
        .map do |row|
          referrer = row['referrer']
          visits = row['visits'].to_i
          visitors = row['visitors'].to_i
          referrer_type = row['referrer_type']

          {
            referrer: referrer,
            visits: visits,
            visitors: visitors,
            referrer_type: referrer_type
          }
        end

      {
        sessions_per_referrer_type: sessions_per_referrer_type,
        top_50_referrers: top_50_referrers
      }
    end
  end
end
