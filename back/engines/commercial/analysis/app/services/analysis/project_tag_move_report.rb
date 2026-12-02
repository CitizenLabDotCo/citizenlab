# frozen_string_literal: true

module Analysis
  # What ProjectTagMover did, or would do, to one project's tags.
  class ProjectTagMoveReport
    def initialize(project)
      @project = project
      @created = {}
      @merged = {}
      @merged_into_public = {}
      @taggings_copied = 0
      @skipped = Hash.new(0)
      @queued_analysis_ids = []
    end

    # A tag merged into a project tag created earlier in the same run, as for
    # survey questions sharing a tag name, counts as created once.
    def add_tag(name, topic, created:, taggings_copied:)
      @taggings_copied += taggings_copied

      if created
        @created[topic.id] = name
        return
      end
      return if @created.key?(topic.id)

      @merged[topic.id] = name
      # Merging into a public tag shows the analysis tag to everyone who sees
      # the project's tags, so a person checks each of these.
      @merged_into_public[topic.id] = name if topic.publicly_visible?
    end

    def add_skipped(tag_type)
      @skipped[tag_type] += 1
    end

    def add_queued(analysis)
      @queued_analysis_ids << analysis.id
    end

    def to_h
      {
        project_id: @project.id,
        project_slug: @project.slug,
        tags_created: @created.values.uniq,
        tags_merged: @merged.values.uniq,
        tags_merged_into_public: @merged_into_public.values.uniq,
        taggings_copied: @taggings_copied,
        skipped_tags: @skipped.to_h,
        queued_analysis_ids: @queued_analysis_ids
      }
    end
  end
end
