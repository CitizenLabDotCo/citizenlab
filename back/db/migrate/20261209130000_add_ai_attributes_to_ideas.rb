# frozen_string_literal: true

# What Auto-tag finds out about an input that is not a tag: its sentiment
# (positive, negative or neutral), the language it is written in (a two-letter
# code) and whether its reactions are controversial. Empty until Auto-tag runs
# the method on the input. For managers only.
class AddAIAttributesToIdeas < ActiveRecord::Migration[7.2]
  def change
    add_column :ideas, :sentiment, :string
    add_column :ideas, :language, :string
    # Empty means not checked yet, apart from checked and not controversial.
    add_column :ideas, :controversial, :boolean # rubocop:disable Rails/ThreeStateBooleanColumn
  end
end
