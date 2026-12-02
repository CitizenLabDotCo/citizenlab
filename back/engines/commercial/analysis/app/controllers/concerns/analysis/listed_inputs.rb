# frozen_string_literal: true

require 'active_support/concern'

module Analysis
  # For AI features started from the input manager: `filters` takes the
  # parameters of the ideas index, so the feature reads the inputs the manager
  # has listed.
  module ListedInputs
    extend ActiveSupport::Concern

    private

    # The ids of the listed inputs in the project, the most recent first.
    # Empty filters are dropped: a JSON body keeps the empty lists and strings
    # that the ideas index never receives in its query string, where an empty
    # list would match nothing. `false` stays: `transitive: false` matters.
    def listed_input_ids(project)
      filters = params.fetch(:filters, {}).reject { |_key, value| value.respond_to?(:empty?) && value.empty? }
      listed = IdeasFinder.new(
        filters,
        scope: policy_scope(Idea).submitted_or_published,
        current_user:,
        survey_responses: true
      ).find_records
      Idea.where(id: listed.pluck(:id), project:).order(created_at: :desc, id: :asc).pluck(:id)
    end
  end
end
