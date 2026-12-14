# frozen_string_literal: true

# Adds and removes the tags of a project (its input topics) on its inputs:
# ideas and survey responses alike. #update! does not depend on the form;
# #form_topic_ids works out what the topics question of a form sets.
class IdeaTagsService
  # Tags set here are a manager's. All or nothing: when one tag can't go on one
  # of the inputs, nothing changes. Adding a tag the input already has as an
  # auto tag makes it a manager's.
  def update!(inputs, add_topic_ids: [], remove_topic_ids: [])
    added = find_topics(add_topic_ids, inputs)
    removed = find_topics(remove_topic_ids, inputs)

    ActiveRecord::Base.transaction do
      IdeasInputTopic.where(idea: inputs, input_topic: removed).destroy_all
      inputs.product(added).each do |input, topic|
        tagging = IdeasInputTopic.find_or_create_by!(idea: input, input_topic: topic) { |new_tagging| new_tagging.source = 'manager' }
        tagging.update!(auto_tagging_method: nil, source: 'manager') if tagging.auto?
      end
    end
  end

  # The tags an input gets from its form's topics field. Only a moderator can
  # pick internal tags. Others can't pick them, and can't remove the ones the
  # input already has: they don't see them in the form.
  #
  # Also records who sets the tags on an existing input (Idea#tagging_source):
  # a moderator does so as a manager, anyone else as the resident. Tags picked
  # when posting are always the resident's.
  def form_topic_ids(requested_ids, project:, user:, input: nil)
    moderator = user && UserRoleService.new.can_moderate_project?(project, user)
    input.tagging_source = moderator ? 'manager' : 'resident' if input&.persisted?
    return requested_ids if moderator

    picked_ids = InputTopic.publicly_visible.where(id: requested_ids).pluck(:id)
    kept_ids = input&.persisted? ? input.input_topics.where.not(id: InputTopic.publicly_visible.select(:id)).pluck(:id) : []
    picked_ids + kept_ids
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
