# frozen_string_literal: true

module AdminApi
  # The health of the Community Monitor as `/admin_api/v2` gives it: per
  # quarter, the numbers of the health score widget of the dashboard.
  class CommunityMonitorHealth
    VALUES = (1..5)

    def initialize(phase = CommunityMonitorService.new.phase)
      @phase = phase
    end

    def to_a
      return [] unless @phase

      # The dashboard has the average 0 where nobody answered.
      summary.dig(:overall, :averages).select { |_, average| average.positive? }.map do |quarter, average|
        {
          period: quarter.sub('-', '-Q'),
          average: average,
          counts: counts(quarter),
          categories: categories(quarter)
        }
      end
    end

    private

    # How many answers each value of the scale got, over all questions.
    def counts(quarter)
      totals = summary.dig(:overall, :totals, quarter) || {}
      VALUES.index_with { |value| totals[value].to_i }
    end

    def categories(quarter)
      summary.dig(:categories, :averages)
        .transform_values { |averages| averages[quarter] }
        .select { |_, average| average&.positive? }
    end

    def summary
      @summary ||= Surveys::AverageGenerator.new(
        @phase,
        input_type: 'sentiment_linear_scale',
        exclude_admins_and_moderators: StatisticsRoleExclusion.new.exclude_admins_and_moderators?
      ).summary_averages_by_quarter
    end
  end
end
