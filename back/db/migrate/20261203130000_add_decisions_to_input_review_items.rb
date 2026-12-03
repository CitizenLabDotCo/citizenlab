# frozen_string_literal: true

# What the manager decided for each input AI proposed from a review item's
# message: added (with the input it became) or discarded.
class AddDecisionsToInputReviewItems < ActiveRecord::Migration[7.2]
  def change
    add_column :input_review_items, :decisions, :jsonb, null: false, default: {}
  end
end
