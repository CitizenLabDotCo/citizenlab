# frozen_string_literal: true

# The history of managers correcting a survey response's answers. The rows hold
# answer values, so they go with their response however it is deleted.
class CreateIdeaAnswerEdits < ActiveRecord::Migration[7.2]
  def change
    create_table :idea_answer_edits, id: :uuid do |t|
      # Both indexes serve the foreign keys: listing and cascading by response, nullifying by user.
      t.references :idea, type: :uuid, null: false, foreign_key: { on_delete: :cascade }, index: true
      t.references :user, type: :uuid, foreign_key: { on_delete: :nullify }, index: true
      t.jsonb :answer_changes, null: false, default: []
      t.text :reason
      t.timestamps
    end
  end
end
