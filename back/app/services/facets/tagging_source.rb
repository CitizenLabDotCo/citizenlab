# frozen_string_literal: true

module Facets
  # How many inputs have a tag set by each source: resident, manager or ai.
  # `taggings`: the taggings that count, such as the ones the user may see.
  class TaggingSource
    def initialize(taggings)
      @taggings = taggings
    end

    def key = 'tag_source'

    def counts(ideas)
      @taggings.where(idea_id: ideas.select(:id)).group(:source).distinct.count(:idea_id)
    end
  end
end
