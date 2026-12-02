# frozen_string_literal: true

# Messages from other channels (an email, a WhatsApp message, a voicemail
# transcript) waiting for a manager to turn them into inputs. The raw text can
# hold personal data: it is wiped once the item is approved or rejected, and
# the database deletes the item with its phase.
class CreateInputReviewItems < ActiveRecord::Migration[7.2]
  def change
    create_table :input_review_items, id: :uuid do |t|
      t.references :phase, type: :uuid, null: false, foreign_key: { on_delete: :cascade }
      t.string :channel, null: false
      t.string :kind, null: false
      t.text :raw_text
      t.string :from_label
      t.datetime :received_at, null: false
      t.string :status, null: false, default: 'pending'
      t.string :reject_reason
      t.text :reject_note
      t.string :ai_status, null: false, default: 'pending'
      t.jsonb :ai_result, null: false, default: {}
      t.uuid :input_ids, array: true, null: false, default: []
      t.datetime :reviewed_at
      t.timestamps
    end
  end
end
