# frozen_string_literal: true

class AddAutoTaggingMethodToIdeasInputTopics < ActiveRecord::Migration[7.1]
  def change
    # The AI analysis method that put the tag on the input. Empty when a
    # person did.
    add_column :ideas_input_topics, :auto_tagging_method, :string
  end
end
