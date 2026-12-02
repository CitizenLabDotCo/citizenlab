# frozen_string_literal: true

module Analysis
  # Applies the suggestions a manager kept as project tags, creating the new
  # tags they kept, then deletes the run. All or nothing.
  class TagSuggestionAcceptance
    def initialize(run, user)
      @run = run
      @user = user
    end

    # accepted: [{ topic_id:, input_ids: }] for an existing tag, or
    # [{ name:, input_ids: }] for a new one. Only inputs the run suggested for
    # that tag are tagged.
    def accept!(accepted)
      ActiveRecord::Base.transaction do
        accepted.each { |group| apply!(group) }
        @run.destroy!
      end
    end

    private

    def apply!(group)
      suggested = @run.group_for(topic_id: group[:topic_id], name: group[:name])
      raise ActiveRecord::RecordNotFound if !suggested

      inputs = project.ideas.where(id: Array(group[:input_ids]) & suggested['input_ids']).to_a
      return if inputs.empty?

      topic = suggested['topic_id'] ? project.input_topics.find(suggested['topic_id']) : find_or_create_topic!(suggested['name'])
      IdeaTagsService.new.update!(inputs, add_topic_ids: [topic.id])
    end

    # A tag of that name may have been added since the run, by hand or by an
    # earlier acceptance. A new tag is internal: a manager makes it public.
    def find_or_create_topic!(name)
      existing = project.input_topics.roots.find do |topic|
        topic.title_multiloc[@run.locale].to_s.casecmp?(name)
      end
      return existing if existing

      topic = project.input_topics.create!(title_multiloc: { @run.locale => name }, description_multiloc: {}, internal: true)
      SideFxInputTopicService.new.after_create(topic, @user)
      topic
    end

    def project
      @run.project
    end
  end
end
