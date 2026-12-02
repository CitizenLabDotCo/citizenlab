# frozen_string_literal: true

class Analysis::WebApi::V1::TagSuggestionRunSerializer < WebApi::V1::BaseSerializer
  attributes :status, :total_count, :suggest_new_tags, :suggestions, :created_at

  attribute :inputs_count do |run|
    run.input_ids.size
  end

  # How each suggested input reads in the list, worked out from the inputs as
  # they are now, so the run doesn't have to keep any of their text.
  attribute :input_titles, if: proc { |run| run.succeeded? } do |run|
    input_ids = run.suggestions.flat_map { |group| group['input_ids'] }.uniq
    Analysis::TagSuggestionService.new(run).input_titles(input_ids)
  end
end
