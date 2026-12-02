# frozen_string_literal: true

# The outcome of checking an input for likely spam: which signals it shows, and
# which of them a manager dismissed by marking the input as not spam. Holds
# digests of the content, never the content itself.
class CreateIdeaSpamChecks < ActiveRecord::Migration[7.2]
  def change
    create_table :idea_spam_checks, id: :uuid do |t|
      t.references :idea, type: :uuid, null: false, foreign_key: { on_delete: :cascade }, index: { unique: true }
      # Looked up on every submitted input, to find earlier inputs with the same text.
      t.string :text_digest, index: true
      t.string :answers_digest
      t.string :reasons, array: true, null: false, default: []
      t.string :dismissed_reasons, array: true, null: false, default: []
      t.timestamps
    end
  end
end
