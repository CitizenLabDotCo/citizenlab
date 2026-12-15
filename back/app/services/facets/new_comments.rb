# frozen_string_literal: true

module Facets
  # Counts the published comments posted on the ideas since a time: the
  # "New comments" metric, next to the ideas that have them.
  class NewComments
    def initialize(since)
      @since = Time.zone.parse(since.to_s)
    end

    def key = 'new_comments'

    def counts(ideas)
      Comment.published.where(idea_id: ideas.select(:id), created_at: @since..).count
    end
  end
end
