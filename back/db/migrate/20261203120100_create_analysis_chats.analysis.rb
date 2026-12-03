# This migration comes from analysis (originally 20261203120000)
# frozen_string_literal: true

# A chat groups the questions a manager asks AI about the inputs of a phase,
# so follow-up questions can read the earlier answers. The questions stay
# questions of the phase's analysis, so the AI analysis screens show them too.
# `looked_for`, `matched_count` and `follow_ups` describe a cited answer;
# `feedback` is a manager's thumbs up or down.
class CreateAnalysisChats < ActiveRecord::Migration[7.2]
  def change
    create_table :analysis_chats, id: :uuid do |t|
      # The indexes serve the foreign keys and the list of a manager's chats.
      t.references :phase, type: :uuid, null: false, foreign_key: { on_delete: :cascade }, index: true
      t.references :user, type: :uuid, foreign_key: { on_delete: :nullify }, index: true
      t.timestamps
    end

    # The index serves loading a chat's questions and nullifying them with the
    # chat. Per-tenant tables are small, so a plain index in the transaction.
    safety_assured do
      add_reference :analysis_questions, :chat, type: :uuid, foreign_key: { to_table: :analysis_chats, on_delete: :nullify }, index: true
    end
    add_column :analysis_questions, :looked_for, :text
    add_column :analysis_questions, :matched_count, :integer
    add_column :analysis_questions, :follow_ups, :jsonb, null: false, default: []
    add_column :analysis_questions, :feedback, :string
  end
end
