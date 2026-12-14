# This migration comes from analysis (originally 20261203141000)
# frozen_string_literal: true

# Auto-tagging from the input manager applies tags directly, so suggestions
# waiting for a review make way for a record of each auto-tag run.
class ReplaceTagSuggestionRunsWithAutoTagRuns < ActiveRecord::Migration[7.2]
  def change
    drop_table :analysis_tag_suggestion_runs, id: :uuid do |t|
      t.references :phase, type: :uuid, null: false, foreign_key: { on_delete: :cascade }, index: true
      t.references :user, type: :uuid, foreign_key: { on_delete: :nullify }, index: true
      t.string :status, null: false, default: 'queued'
      t.jsonb :input_ids, null: false, default: []
      t.integer :total_count, null: false, default: 0
      t.boolean :suggest_new_tags, null: false, default: false
      t.string :locale, null: false
      t.jsonb :suggestions, null: false, default: []
      t.timestamps
    end

    create_table :analysis_auto_tag_runs, id: :uuid do |t|
      # The indexes serve the foreign keys and finding a phase's latest run.
      t.references :phase, type: :uuid, null: false, foreign_key: { on_delete: :cascade }, index: true
      t.references :user, type: :uuid, foreign_key: { on_delete: :nullify }, index: true
      t.references :background_task, type: :uuid, null: false, foreign_key: { to_table: :analysis_background_tasks, on_delete: :cascade }, index: true
      t.string :status, null: false, default: 'queued'
      t.integer :tags_count
      t.timestamps
    end
  end
end
