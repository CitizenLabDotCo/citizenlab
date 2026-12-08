# This migration comes from analysis (originally 20261208090000)
# frozen_string_literal: true

# How many inputs an auto-tag run got through, so a run that failed partway
# can say how far it got.
class AddDoneCountToAnalysisAutoTagRuns < ActiveRecord::Migration[7.2]
  def change
    add_column :analysis_auto_tag_runs, :done_count, :integer
  end
end
