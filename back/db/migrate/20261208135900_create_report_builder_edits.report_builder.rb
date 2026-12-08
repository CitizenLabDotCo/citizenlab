# frozen_string_literal: true

# This migration comes from report_builder (originally 20261208140000)

class CreateReportBuilderEdits < ActiveRecord::Migration[7.1]
  def change
    create_table :report_builder_edits, id: :uuid do |t|
      # Indexed: the latest entry of a report is read on every save, to decide whether
      # the save joins it.
      t.references :report, type: :uuid, null: false, foreign_key: { to_table: :report_builder_reports }
      # Indexed: deleting a user clears their entries by user_id.
      t.references :user, type: :uuid, foreign_key: true
      t.string :source, null: false
      t.string :kind, null: false

      t.timestamps
    end
  end
end
