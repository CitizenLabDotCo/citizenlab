# frozen_string_literal: true

# This migration comes from report_builder (originally 20261130100000)
class AllowSeveralReportsPerProject < ActiveRecord::Migration[7.1]
  def change
    # A project can have any number of reports, as a phase can. The index stays,
    # without the uniqueness: a project's reports are looked up by it.
    remove_index :report_builder_reports, :project_id, unique: true
    add_index :report_builder_reports, :project_id
  end
end
