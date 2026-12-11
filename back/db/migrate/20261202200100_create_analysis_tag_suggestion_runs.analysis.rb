# This migration comes from analysis (originally 20261202200000)
# frozen_string_literal: true

# A manager asking AI which project tags fit the inputs of a phase. A run is
# short-lived: it is deleted once accepted, or after a day. It keeps input
# ids and tag names, never input text.
class CreateAnalysisTagSuggestionRuns < ActiveRecord::Migration[7.2]
  def change
    create_table :analysis_tag_suggestion_runs, id: :uuid do |t|
      # The indexes serve the foreign keys: cascading by phase, nullifying by user.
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
  end
end
