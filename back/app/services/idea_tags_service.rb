# frozen_string_literal: true

# Adds and removes the tags of a project (its input topics) on its inputs:
# ideas and survey responses alike. Unlike the topics question of an idea
# form, this does not depend on the form.
class IdeaTagsService
  # All or nothing: when one tag can't go on one of the inputs, nothing changes.
  def update!(inputs, add_topic_ids: [], remove_topic_ids: [])
    added = find_topics(add_topic_ids, inputs)
    removed = find_topics(remove_topic_ids, inputs)

    ActiveRecord::Base.transaction do
      IdeasInputTopic.where(idea: inputs, input_topic: removed).destroy_all
      inputs.product(added).each do |input, topic|
        IdeasInputTopic.find_or_create_by!(idea: input, input_topic: topic)
      end
    end
  end

  private

  # A tag belongs to one project, so it can only go on that project's inputs.
  def find_topics(topic_ids, inputs)
    topic_ids = Array(topic_ids).uniq
    topics = InputTopic.where(id: topic_ids).to_a
    raise ActiveRecord::RecordNotFound if topics.size < topic_ids.size

    project_ids = inputs.map(&:project_id).uniq
    raise ActiveRecord::RecordNotFound if topics.any? { |topic| project_ids != [topic.project_id] }

    topics
  end
end
