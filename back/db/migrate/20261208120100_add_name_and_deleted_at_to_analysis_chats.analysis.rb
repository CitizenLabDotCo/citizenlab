# This migration comes from analysis (originally 20261208120000)
# frozen_string_literal: true

# A chat gets a name a manager can change: until now it was named after its
# first question, which existing chats are named after here. `deleted_at`
# marks a chat that was deleted but can still be restored; it is destroyed
# for good a while later (see DeleteChatJob).
class AddNameAndDeletedAtToAnalysisChats < ActiveRecord::Migration[7.2]
  def up
    add_column :analysis_chats, :name, :string
    add_column :analysis_chats, :deleted_at, :datetime

    # Per-tenant tables are small: one update, in the transaction.
    safety_assured do
      execute <<~SQL.squish
        UPDATE analysis_chats
        SET name = LEFT(REGEXP_REPLACE(first_questions.question, '\\s+', ' ', 'g'), 80)
        FROM (
          SELECT DISTINCT ON (chat_id) chat_id, question
          FROM analysis_questions
          WHERE chat_id IS NOT NULL
          ORDER BY chat_id, created_at
        ) AS first_questions
        WHERE first_questions.chat_id = analysis_chats.id
      SQL
    end
  end

  def down
    remove_column :analysis_chats, :deleted_at
    remove_column :analysis_chats, :name
  end
end
