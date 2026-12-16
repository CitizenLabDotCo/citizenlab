# frozen_string_literal: true

module AdminApi
  # What residents wrote under one question of the Community Monitor in one
  # quarter, as `/admin_api/v2` gives it: one page of comments, and the summary
  # that the analysis of the dashboard made of them, if there is one.
  class CommunityMonitorComments
    PER_PAGE = 20
    PERIOD = /\A(\d{4})-Q([1-4])\z/
    FEELINGS = { 'negative' => %w[1 2], 'neutral' => %w[3], 'positive' => %w[4 5] }.freeze
    # The filters that the dashboard gives the summary it makes by itself for the comments of a quarter.
    # A summary with another filter (a tag, a search, more quarters) is of something else.
    SUMMARY_FILTERS = %w[input_follow_up_not_empty input_custom_field_no_empty_values published_at_from published_at_to limit].freeze
    # A summary names the answers it used by their id, as [id]. The dashboard makes links of them.
    REFERENCE = /\s?\[?\h{8}-\h{4}-\h{4}-\h{4}-\h{12}\]?,?/

    class Refused < StandardError
      attr_reader :code

      def initialize(code)
        @code = code
        super
      end
    end

    def initialize(question_id:, period: nil, feeling: nil, page: nil, phase: CommunityMonitorService.new.phase)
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
          .with_text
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

    # In the time of the platform, as the scores and the health score count an answer.
    def quarter
      first_day.in_time_zone.beginning_of_day..first_day.end_of_quarter.in_time_zone.end_of_day
    end

    def first_day
      year, number = @period.match(PERIOD).captures.map(&:to_i)
      Date.new(year, (number * 3) - 2, 1)
    end

    # The newest summary that the dashboard made of the comments of this question in this quarter.
    def summary
      insight = summary_insights.max_by { it.insightable.generated_at || it.insightable.created_at }
      return nil unless insight

      made = insight.insightable
      { text: made.summary.gsub(REFERENCE, ''), generated_at: (made.generated_at || made.created_at).utc.iso8601, comments: insight.inputs_ids.to_a.size }
    end

    def summary_insights
      Analysis::Insight
        .where(analysis: Analysis::Analysis.where(phase_id: @phase.id, main_custom_field_id: question.id, show_insights: true), insightable_type: 'Analysis::Summary')
        .where("filters->>'input_follow_up_not_empty' = 'true'")
        .where('filters @> ?', { published_at_from: first_day.iso8601, published_at_to: first_day.end_of_quarter.iso8601 }.to_json)
        .includes(insightable: :background_task)
        .select { (it.filters.keys - SUMMARY_FILTERS).empty? && it.insightable.summary.present? && it.insightable.background_task.state == 'succeeded' }
    end
  end
end
