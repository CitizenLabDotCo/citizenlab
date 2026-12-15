# frozen_string_literal: true

module Facets
  # Counts the ideas that are likely spam: the filter has one option.
  class LikelySpam
    def key = 'likely_spam'

    def counts(ideas)
      ideas.where(id: IdeaSpamCheck.likely_spam.select(:idea_id)).count
    end
  end
end
