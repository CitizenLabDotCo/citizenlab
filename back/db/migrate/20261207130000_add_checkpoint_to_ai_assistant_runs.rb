# frozen_string_literal: true

class AddCheckpointToAIAssistantRuns < ActiveRecord::Migration[7.2]
  def change
    # What a run needs to continue after its job was killed or retried. Null until
    # the first checkpoint.
    add_column :ai_assistant_runs, :checkpoint, :jsonb
  end
end
