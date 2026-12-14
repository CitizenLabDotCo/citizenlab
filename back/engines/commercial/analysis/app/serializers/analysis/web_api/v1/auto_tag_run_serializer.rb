# frozen_string_literal: true

class Analysis::WebApi::V1::AutoTagRunSerializer < WebApi::V1::BaseSerializer
  attributes :status, :auto_tagging_method, :tags_count, :done_count, :created_at

  attribute :inputs_count do |run|
    run.input_ids.size
  end

  # From 0 to 1, while the method runs.
  attribute :progress do |run|
    run.background_task.progress if run.status == 'in_progress'
  end
end
