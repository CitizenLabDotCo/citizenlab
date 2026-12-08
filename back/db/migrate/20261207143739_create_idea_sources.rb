# frozen_string_literal: true

# How a survey response got here. The values are copies: a row never points at the visit,
# because a visit carries the visitor hash and, after sign-in, the user.
class CreateIdeaSources < ActiveRecord::Migration[7.2]
  def change
    create_table :idea_sources, id: :uuid do |t|
      # Unique: a response has one source.
      t.references :idea, null: false, type: :uuid, index: { unique: true },
        foreign_key: { on_delete: :cascade }
      t.string :entry_point, null: false
      t.string :referrer_domain
      t.string :utm_campaign

      t.timestamps
    end
  end
end
