# frozen_string_literal: true

module Analysis
  # What ProjectTagMover did, or would do, to one project's tags.
  class ProjectTagMoveReport
    def initialize(project)
      @project = project
      @created = {}
      @reused = {}
      # Reused tags that residents see. The taggings added to them stay hidden
      # from residents; listed so a person can check the match.
      @clashes = {}
      @taggings_added = 0
      @skipped = Hash.new(0)
      @attributes_filled = Hash.new(0)
      @queued_analysis_ids = []
    end

    # A tag reused after it was created earlier in the same run, as for survey
    # questions sharing a tag name, counts as created once.
    def add_tag(topic, outcome:, taggings_added:)
      @taggings_added += taggings_added
      title = topic.title_multiloc.values.first

      case outcome
      when :created then @created[topic.id] = title
      when :reused
        @reused[topic.id] = title if !@created.key?(topic.id)
        @clashes[topic.id] = title if !topic.internal
      end
    end

    def add_skipped(tag_type)
      @skipped[tag_type] += 1
    end

    # Inputs given a sentiment, language or controversial attribute.
    def add_attributes(counts)
      counts.each { |column, count| @attributes_filled[column] += count }
    end

    def add_queued(analysis)
      @queued_analysis_ids << analysis.id
    end

    def to_h
      {
        project_id: @project.id,
        project_slug: @project.slug,
        tags_created: @created.values.uniq,
        tags_reused: @reused.values.uniq,
        clashes_with_public_tags: @clashes.values.uniq,
        taggings_added: @taggings_added,
        skipped_tags: @skipped.to_h,
        attributes_filled: @attributes_filled.to_h,
        queued_analysis_ids: @queued_analysis_ids,
        counts: {
          tags_created: @created.size,
          tags_reused: @reused.size,
          clashes_with_public_tags: @clashes.size,
          taggings_added: @taggings_added
        }
      }
    end
  end
end
