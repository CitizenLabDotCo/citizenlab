# frozen_string_literal: true

module AdminApi
  # The Community Monitor scores as `/admin_api/v2` gives them: per question
  # and quarter, pooled as the dashboard does.
  class CommunityMonitorScores
    def initialize(phase = CommunityMonitorService.new.phase)
      @phase = phase
    end

    def to_a
      return [] unless @phase

      sums.map do |question_id, year, quarter, answer_sum, answer_count|
        {
          question_id: question_id,
          period: "#{year}-Q#{quarter}",
          # A float, as the dashboard: a decimal rounds some averages the other way.
          average: (answer_sum.to_f / answer_count).round(1),
          answers: answer_count
        }
      end
    end

    private

    def sums
      rows
        .group(:question_id, :year, :quarter)
        .order(:year, :quarter, :question_id)
        .pluck(:question_id, :year, :quarter, Arel.sql('SUM(answer_sum)'), Arel.sql('SUM(answer_count)::integer'))
    end

    def rows
      rows = Analytics::Reporting::CommunityMonitorScore.where(phase_id: @phase.id)
      return rows unless StatisticsRoleExclusion.new.exclude_admins_and_moderators?

      rows.where(staff: false)
    end
  end
end
