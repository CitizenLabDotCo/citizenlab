# frozen_string_literal: true

module Analysis
  # What ProjectTagMover did, or would do, to one project's tags.
  class ProjectTagMoveReport
    def initialize(project)
      @project = project
      @created = {}
      @merged = {}
      # Internal tags made because a public tag had the name: a person checks
      # whether to merge them by hand.
      @kept_separate = {}
      @taggings_copied = 0
      @skipped = Hash.new(0)
      @queued_analysis_ids = []
    end

    # A tag merged into a project tag created earlier in the same run, as for
    # survey questions sharing a tag name, counts as created once.
    def add_tag(topic, outcome:, taggings_copied:)
      @taggings_copied += taggings_copied
      title = topic.title_multiloc.values.first

      case outcome
      when :created then @created[topic.id] = title
      when :kept_separate then @kept_separate[topic.id] = title
      when :merged then @merged[topic.id] = title if !@created.key?(topic.id)
      end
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
        tags_kept_separate_from_public: @kept_separate.values.uniq,
        taggings_copied: @taggings_copied,
        skipped_tags: @skipped.to_h,
        queued_analysis_ids: @queued_analysis_ids
      }
    end
  end
end
