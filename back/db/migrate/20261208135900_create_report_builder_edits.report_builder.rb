# frozen_string_literal: true

# This migration comes from report_builder (originally 20261208140000)

class CreateReportBuilderEdits < ActiveRecord::Migration[7.1]
  def change
    create_table :report_builder_edits, id: :uuid do |t|
      t.references :report, type: :uuid, null: false, foreign_key: { to_table: :report_builder_reports }
      t.references :user, type: :uuid, foreign_key: true
      t.string :source, null: false
      t.string :kind, null: false

      t.timestamps
    end
  end
end
