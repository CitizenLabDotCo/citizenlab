module ReportBuilder
  class Queries::Analytics::InputStatus < Queries::Analytics::Base
    def run_query(
      start_at: nil,
      end_at: nil,
      project_id: nil,
      phase_id: nil,
      exclude_admins_and_moderators: false,
      **_other_props
    )
      refuse_unfiltered_ids!(phase_id)

      inputs = Analytics::FactPost
        .left_joins(:dimension_type, :dimension_project, :dimension_date_created)
        .where(dimension_type: { name: 'idea' }, publication_status: 'published')
        .where(project_condition('dimension_project.id', project_id))
        .where(date_condition(:dimension_date_created, start_at, end_at))
      inputs = without_admins_and_moderators(inputs, exclude_admins_and_moderators)

      feedback = pluck_rows(
        inputs,
        'sum_feedback_none' => 'SUM(feedback_none)',
        'sum_feedback_official' => 'SUM(feedback_official)',
        'sum_feedback_status_change' => 'SUM(feedback_status_change)',
        'avg_feedback_time_taken' => 'AVG(feedback_time_taken)'
      )

      inputs_by_status = pluck_rows(
        with_dimensions(inputs, :dimension_status).group('dimension_status.id'),
        'dimension_status.id' => nil,
        'count' => 'COUNT(*)',
        'first_dimension_status_title_multiloc' => '(array_agg(dimension_status.title_multiloc))[1]',
        'first_dimension_status_color' => '(array_agg(dimension_status.color))[1]'
      )

      [feedback, inputs_by_status]
    end
  end
end
