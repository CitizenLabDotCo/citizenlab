# frozen_string_literal: true

# This migration comes from analytics (originally 20261209100000)
# Inputs in the deleted bin leave the dashboard and reporting views, and so do
# the comments, reactions, official feedback, status changes and imports tied
# to them. ExcludeDeletedInputsFromReportingViews only left out the inputs.
class ExcludeBinnedInputsActivityFromReportingViews < ActiveRecord::Migration[7.2]
  VIEWS = {
    analytics_fact_posts: 10,
    analytics_fact_participations: 10,
    reporting_contributions: 5,
    reporting_comments: 2,
    reporting_official_feedbacks: 3,
    reporting_input_status_changes: 2,
    reporting_input_imports: 2,
    reporting_input_reactions: 2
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
