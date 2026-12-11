# frozen_string_literal: true

# This migration comes from moderation (originally 20261209100200)
# Inputs in the deleted bin and their comments leave the moderation list until
# they are restored.
class ExcludeBinnedInputsFromModerations < ActiveRecord::Migration[7.2]
  def change
    replace_view :moderation_moderations, version: 5, revert_to_version: 4
  end
end
