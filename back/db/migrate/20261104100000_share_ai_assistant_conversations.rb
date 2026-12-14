# frozen_string_literal: true

# Lets a feature other than the assistant keep its chat in these tables: the report
# builder stores one conversation per report, shared by everyone who edits it.
class ShareAIAssistantConversations < ActiveRecord::Migration[7.2]
  def change
    # No owner means a conversation shared by everyone with access to its subject.
    change_column_null :ai_assistant_conversations, :user_id, true
    reversible do |dir|
      # Going back means every conversation has an owner again, which a shared one
      # has not, so it goes — with its messages, tool calls and runs.
      dir.down { safety_assured { execute 'DELETE FROM ai_assistant_conversations WHERE user_id IS NULL' } }
    end

    # A shared conversation is the one chat about its subject, so a second one would
    # split its history in two.
    add_index :ai_assistant_conversations, %i[subject_type subject_id surface_key],
      unique: true, where: 'user_id IS NULL', name: 'index_ai_assistant_conversations_shared_on_subject'

    # Who a message is for. Most are for both and say the same thing to each. A message
    # can also be for the chat panel only (what a person typed, a closing reply) or for
    # the model only (prompt scaffolding, the steps of a long run).
    add_column :ai_assistant_messages, :displayed, :boolean, null: false, default: true
    add_column :ai_assistant_messages, :replayed, :boolean, null: false, default: true
    # Neither flag set is always a mistake: the write was meant for one of them.
    add_check_constraint :ai_assistant_messages, 'displayed OR replayed',
      name: 'message_has_an_audience', validate: false

    # Who wrote it. A shared conversation has no owner, so this is the only record of
    # who said what, and nothing can fill it in after the fact. Nullified rather than
    # cascaded, because the history outlives an account; indexed because that nullify
    # runs on every user deletion.
    safety_assured do
      add_reference :ai_assistant_messages, :author, type: :uuid, null: true,
        foreign_key: { to_table: :users, on_delete: :nullify }
    end
  end
end
