# frozen_string_literal: true

class AddInternalToInputTopics < ActiveRecord::Migration[7.2]
  def change
    add_column :input_topics, :internal, :boolean, null: false, default: false
  end
end
