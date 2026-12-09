# This migration comes from analysis (originally 20261209120000)
# frozen_string_literal: true

# Where each tagging the move of AI analysis tags to project tags added came
# from, so the move can be explained and undone.
class CreateAnalysisMovedTaggings < ActiveRecord::Migration[7.2]
  def change
    create_table :analysis_moved_taggings, id: :uuid do |t|
      # Unique: a tagging is added by one move. The index also serves the
      # foreign key, which goes with the tagging.
      t.references :ideas_input_topic, type: :uuid, null: false, foreign_key: { on_delete: :cascade }, index: { unique: true }
      # The analysis tag, its analysis and the survey question that analysis
      # is about. Kept when those are deleted, as a record of the move.
      t.references :tag, type: :uuid, foreign_key: { to_table: :analysis_tags, on_delete: :nullify }, index: true
      t.references :analysis, type: :uuid, foreign_key: { to_table: :analysis_analyses, on_delete: :nullify }, index: true
      t.references :custom_field, type: :uuid, foreign_key: { on_delete: :nullify }, index: true
      # Whether the move made the project tag, so an undo deletes it too.
      t.boolean :input_topic_created, null: false, default: false
      t.timestamps
    end
  end
end
