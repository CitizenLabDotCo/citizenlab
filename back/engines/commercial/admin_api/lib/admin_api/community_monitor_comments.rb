# frozen_string_literal: true

module AdminApi
  # What residents wrote under one question of the Community Monitor in one
  # quarter, as `/admin_api/v2` gives it: one page of comments, and the summary
  # that the analysis of the dashboard made of them, if there is one.
  class CommunityMonitorComments
    PER_PAGE = 20
    PERIOD = /\A(\d{4})-Q([1-4])\z/
    FEELINGS = { 'negative' => %w[1 2], 'neutral' => %w[3], 'positive' => %w[4 5] }.freeze
    NOT_BLANK = "regexp_replace(custom_field_answers.value #>> '{}', '[[:space:]]+', '', 'g') != ''"

    class Refused < StandardError
      attr_reader :code

      def initialize(code)
        @code = code
        super
      end
    end

    def initialize(question_id:, period:, feeling: nil, page: nil, phase: CommunityMonitorService.new.phase)
      @phase = phase
      @question_id = question_id
      @period = period.to_s
      @feeling = feeling.presence
      @page = page.presence || 1
    end

    def to_h
      raise Refused, 'invalid' unless valid?
      raise Refused, 'not_found' unless question

      { comments: page_of_comments, total: comments.count, page: @page.to_i, per_page: PER_PAGE, summary: summary }
    end

    private

    def valid?
      PERIOD.match?(@period) && (@feeling.nil? || FEELINGS.key?(@feeling)) && @page.to_s.match?(/\A[1-9]\d{0,5}\z/)
    end

    def question
      @question ||= CustomField.find_by(id: @question_id, input_type: 'sentiment_linear_scale', resource: @phase&.custom_form) if @phase&.custom_form
    end

    # The newest first. A comment has no author and no date: only its text and the answer it explains.
    def page_of_comments
      comments.order('ideas.created_at DESC, custom_field_answers.id').offset((@page.to_i - 1) * PER_PAGE).limit(PER_PAGE)
        .pluck(Arel.sql("custom_field_answers.value #>> '{}'"), Arel.sql("scores.value #>> '{}'"))
        .map { |text, value| { text: text, value: value&.to_i } }
    end

    def comments
      @comments ||= begin
        scope = CustomFieldAnswer
          .where(custom_field: question, key: "#{question.key}_follow_up", answerable_type: 'Idea', answerable_id: inputs)
          .where(NOT_BLANK)
          .joins('INNER JOIN ideas ON ideas.id = custom_field_answers.answerable_id')
          .joins(CustomFieldAnswer.sanitize_sql_array([<<~SQL.squish, question.key]))
            LEFT JOIN custom_field_answers scores ON scores.answerable_id = custom_field_answers.answerable_id
              AND scores.answerable_type = 'Idea' AND scores.custom_field_id = custom_field_answers.custom_field_id AND scores.key = ?
          SQL
        @feeling ? scope.where("scores.value #>> '{}' IN (?)", FEELINGS.fetch(@feeling)) : scope
      end
    end

    # The answers that the dashboard counts in the quarter.
    def inputs
      inputs = @phase.ideas.supports_survey.published.where(created_at: quarter)
      inputs = inputs.excluding_admin_and_moderator_authors if StatisticsRoleExclusion.new.exclude_admins_and_moderators?
      inputs.select(:id)
    end

    def quarter
      year, number = @period.match(PERIOD).captures.map(&:to_i)
      first_day = Date.new(year, (number * 3) - 2, 1)
      first_day..first_day.end_of_quarter.end_of_day
    end

    # The newest summary that the dashboard made of the comments of this question in this quarter.
    def summary
      insight = summary_insights.select { quarter.cover?(it.filters['published_at_from'].to_s.to_date) }.max_by { it.insightable.generated_at || it.insightable.created_at }
      return nil unless insight

      made = insight.insightable
      { text: made.summary, generated_at: (made.generated_at || made.created_at).utc.iso8601, comments: insight.inputs_ids.to_a.size }
    end

    def summary_insights
      Analysis::Insight
        .where(analysis: Analysis::Analysis.where(phase_id: @phase.id, main_custom_field_id: question.id), insightable_type: 'Analysis::Summary')
        .where("filters->>'input_follow_up_not_empty' = 'true' AND filters ? 'published_at_from'")
        .includes(:insightable)
        .select { it.insightable.summary.present? && it.insightable.background_task.state == 'succeeded' }
    end
  end
end
