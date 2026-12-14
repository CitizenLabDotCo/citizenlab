# frozen_string_literal: true

module Analysis
  # Undoes the moves of AI analysis tags to project tags (ProjectTagMover) on
  # the current platform, from the records of where each tagging came from
  # (MovedTagging): removes the taggings the moves added, and the project tags
  # they made once those have no taggings left. The analyses were never
  # changed, so they need nothing.
  #
  # A tagging a person has taken over since (it no longer counts as made by AI)
  # stays, and so does its tag.
  class ProjectTagMoveUndoer
    def initialize(dry_run: true)
      @dry_run = dry_run
    end

    # Returns, per project, the taggings removed and kept and the names of the
    # tags deleted. A dry run changes nothing.
    def undo!
      MovedTagging.includes(ideas_input_topic: { input_topic: :project })
        .group_by { |moved| moved.ideas_input_topic.input_topic.project }
        .map { |project, moved_taggings| undo_project!(project, moved_taggings) }
    end

    private

    def undo_project!(project, moved_taggings)
      removed, kept = moved_taggings.partition { |moved| moved.ideas_input_topic.auto_tagging_method == ProjectTagMover::AUTO_TAGGING_METHOD }
      created_topics = moved_taggings.select(&:input_topic_created).map { |moved| moved.ideas_input_topic.input_topic }.uniq
      deleted_topics = []

      ActiveRecord::Base.transaction do
        IdeasInputTopic.where(id: removed.map(&:ideas_input_topic_id)).delete_all if !@dry_run
        deleted_topics = created_topics.select { |topic| deletable?(topic, removed) }
        deleted_topics.each { |topic| delete_topic!(topic) } if !@dry_run
      end

      {
        project_id: project.id,
        project_slug: project.slug,
        taggings_removed: removed.size,
        taggings_kept: kept.size,
        tags_deleted: deleted_topics.map { |topic| topic.title_multiloc.values.first }
      }
    end

    def deletable?(topic, removed)
      removed_ids = removed.map(&:ideas_input_topic_id)
      !topic.children.exists? && !topic.ideas_input_topics.where.not(id: removed_ids).exists?
    end

    def delete_topic!(topic)
      topic.reload.destroy!
      SideFxInputTopicService.new.after_destroy(topic, nil)
    end
  end
end
