# frozen_string_literal: true

module Analysis
  # Writes what the sentiment, language and controversial auto-tagging methods
  # found onto the inputs' own attributes (sentiment, language, controversial)
  # rather than onto tags. The analysis keeps its tags for these, as the AI
  # analysis screen shows them.
  class InputAttributeWriter
    METHODS = %w[sentiment language controversial].freeze

    SENTIMENTS_BY_TAG_NAME = {
      AutoTaggingMethod::Sentiment::POSITIVE_NAME => 'positive',
      AutoTaggingMethod::Sentiment::NEGATIVE_NAME => 'negative'
    }.freeze

    # After an auto-tagging task ran on the given inputs: an input the method
    # went through without tagging it is neutral, or not controversial.
    # Replaces what an earlier run found.
    def write_task!(task, input_ids)
      method = task.auto_tagging_method
      taggings = task.taggings.where(input_id: input_ids).includes(:tag)
      values = taggings.to_h { |tagging| [tagging.input_id, value_for(tagging.tag)] }
      blank_value = { 'sentiment' => 'neutral', 'language' => nil, 'controversial' => false }.fetch(method)

      Idea.where(id: input_ids).find_each do |idea|
        idea.update_columns(column_for(method) => values.fetch(idea.id, blank_value))
      end
    end

    # From the analysis tags of these types: fills attributes that are still
    # empty, so a later Auto-tag run is not overwritten. Returns the number of
    # inputs it changed per attribute.
    def write_tags!(analysis, project)
      counts = Hash.new(0)

      analysis.tags.where(tag_type: METHODS).includes(:taggings).find_each do |tag|
        column = column_for(tag.tag_type)
        value = value_for(tag)
        next if value.nil?

        ideas = project.ideas.where(id: tag.taggings.map(&:input_id), column => nil)
        counts[column] += ideas.update_all(column => value)
      end

      counts
    end

    private

    def column_for(method)
      { 'sentiment' => :sentiment, 'language' => :language, 'controversial' => :controversial }.fetch(method)
    end

    def value_for(tag)
      case tag.tag_type
      when 'sentiment' then SENTIMENTS_BY_TAG_NAME[tag.name]
      when 'language' then tag.name.match?(/\A[a-z]{2}\z/) ? tag.name : nil
      when 'controversial' then true
      end
    end
  end
end
