# frozen_string_literal: true

module Facets
  class IdeaInputTopic
    # topics and taggings: the tags and the taggings that count, such as the
    # ones the user may see. An idea counts under each of these tags it has,
    # and under their parents.
    def initialize(topics: InputTopic.all, taggings: IdeasInputTopic.all, key: 'input_topic_id')
      @topics = topics
      @taggings = taggings
      @key = key
    end

    attr_reader :key

    def counts(ideas)
      IdeasInputTopic
        .from("(#{pairs_sql}) AS ideas_input_topics")
        .where(idea_id: ideas.select(:id))
        .group(:topic_id)
        .count(:idea_id)
    end

    private

    def pairs_sql
      tags = @taggings.where(input_topic_id: @topics.select(:id))
      own = tags.select('ideas_input_topics.idea_id, ideas_input_topics.input_topic_id AS topic_id')
      parents = tags
        .joins(:input_topic)
        .where.not(input_topics: { parent_id: nil })
        .select('ideas_input_topics.idea_id, input_topics.parent_id AS topic_id')

      "#{own.to_sql} UNION #{parents.to_sql}"
    end
  end
end
