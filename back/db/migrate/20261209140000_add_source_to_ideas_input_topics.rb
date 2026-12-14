# frozen_string_literal: true

# Who set a tagging: the resident posting the input, a manager, or AI (with
# the method in auto_tagging_method). Residents only see the tags a person set.
#
# Existing taggings: AI when they have an auto-tagging method. Otherwise
# resident when they were made with the input or with its publication (within
# a minute), on an input with an author that was not imported: the posting
# form sets those. All others were set by a manager.
class AddSourceToIdeasInputTopics < ActiveRecord::Migration[7.2]
  def up
    add_column :ideas_input_topics, :source, :string, null: false, default: 'manager'

    safety_assured do
      execute <<~SQL.squish
        UPDATE ideas_input_topics SET source = 'ai'
        WHERE auto_tagging_method IS NOT NULL
      SQL

      execute <<~SQL.squish
        UPDATE ideas_input_topics SET source = 'resident'
        FROM ideas
        WHERE ideas.id = ideas_input_topics.idea_id
          AND ideas_input_topics.auto_tagging_method IS NULL
          AND ideas.author_id IS NOT NULL
          AND NOT EXISTS (SELECT 1 FROM idea_imports WHERE idea_imports.idea_id = ideas.id)
          AND (
            ideas_input_topics.created_at BETWEEN ideas.created_at - interval '1 minute' AND ideas.created_at + interval '1 minute'
            OR ideas_input_topics.created_at BETWEEN ideas.published_at - interval '1 minute' AND ideas.published_at + interval '1 minute'
          )
      SQL
    end
  end

  def down
    remove_column :ideas_input_topics, :source
  end
end
