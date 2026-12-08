# frozen_string_literal: true

# This migration comes from analytics (originally 20261203160100)
# Survey responses in the deleted bin leave the reporting views, as deleted ones do.
# reporting_input_question_answers gets the same filter in
# ExcludeDeletedInputsFromReportingQuestionAnswers, on top of its multipoint version.
class ExcludeDeletedInputsFromReportingViews < ActiveRecord::Migration[7.2]
  VIEWS = {
    reporting_inputs: 3,
    reporting_input_phases: 2,
    reporting_input_tags: 2,
    reporting_input_analysis_tags: 2,
    reporting_contributions: 4,
    analytics_fact_participations: 9
  }.freeze

  # The views keep their columns, so they can be replaced in place, keeping
  # their grants and the views built on them.
  def up
    VIEWS.each { |view, version| replace_view view, version: version }
  end

  def down
    VIEWS.each { |view, version| replace_view view, version: version - 1 }
  end
end
