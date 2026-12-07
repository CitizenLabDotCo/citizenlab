# frozen_string_literal: true

class AddCheckpointToAIAssistantRuns < ActiveRecord::Migration[7.2]
  def change
    # What a run needs to continue after the job running it was killed or retried.
    # Its shape is the surface's own. Null until the first checkpoint, so a run that
    # never wrote one can be told from one that wrote an empty state. Not indexed:
    # nothing queries into it.
    add_column :ai_assistant_runs, :checkpoint, :jsonb
  end
end
