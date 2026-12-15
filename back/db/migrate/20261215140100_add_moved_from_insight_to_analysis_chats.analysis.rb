# This migration comes from analysis (originally 20261215140000)
# frozen_string_literal: true

# A question or summary of the AI analysis screens is shown as a chat, read
# only, in Ask AI. The chat points to the insight it was moved from and goes
# with it. The unique index lets the move run again, or twice at once, without
# moving an insight twice.
class AddMovedFromInsightToAnalysisChats < ActiveRecord::Migration[7.2]
  def change
    # Per-tenant tables are small, so a plain index in the transaction.
    safety_assured do
      add_reference :analysis_chats, :moved_from_insight, type: :uuid, index: { unique: true },
        foreign_key: { to_table: :analysis_insights, on_delete: :cascade }
    end
  end
end
