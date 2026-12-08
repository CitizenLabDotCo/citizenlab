# frozen_string_literal: true

# This migration comes from analytics (originally 20261208150000)
# Survey responses in the deleted bin leave reporting_input_question_answers,
# as they leave the other reporting views (ExcludeDeletedInputsFromReportingViews).
# The view keeps its columns, so it is replaced in place, keeping its grants and
# reporting_community_monitor_scores, which is built on it.
class ExcludeDeletedInputsFromReportingQuestionAnswers < ActiveRecord::Migration[7.2]
  def change
    replace_view :reporting_input_question_answers, version: 7, revert_to_version: 6
  end
end
