# frozen_string_literal: true

module Analysis
  # Copies the tags managers made in the AI analysis screen, and their
  # taggings, onto the project's tags, so they show in the input manager. Run
  # once per tenant, by hand: see the single_use rake task.
  #
  # Safe to run twice: a tag of the same name is reused and a tagging the input
  # already has is not added again. It only adds project tags and taggings: the
  # analysis and its tags stay as they are, so the report builder and Insights
  # keep reading them.
  class ProjectTagMover
    MOVED_TYPES = %w[custom nlp_topic].freeze
    # platform_topic tags already are project tags, the others are made by AI
    # for the analysis screen only.
    SKIPPED_TYPES = (Tag::TAG_TYPES - MOVED_TYPES).freeze
    # Above this, a run moves the analysis in a background job, so one large
    # analysis doesn't hold up the others.
    JOB_TAGGINGS_COUNT = 5_000

    def initialize(dry_run: true)
      @dry_run = dry_run
    end

    def dry_run?
      @dry_run
    end

    # All analyses of the project, its own and its phases' (including the
    # analyses of one survey question). Each analysis is moved in its own
    # transaction, so a run that stops can be run again from the start. A dry
    # run rolls back everything at the end, so that analyses sharing tag names
    # are reported as they would be moved, large ones included.
    def move_project!(project)
      report = ProjectTagMoveReport.new(project)

      in_dry_run_transaction do
        analyses_of(project).each do |analysis|
          if !dry_run? && analysis.taggings.count > JOB_TAGGINGS_COUNT
            ProjectTagMoveJob.perform_later(analysis)
            report.add_queued(analysis)
          else
            move_into!(analysis, report)
          end
        end
      end

      report.to_h
    end

    def move_analysis!(analysis)
      report = ProjectTagMoveReport.new(analysis.source_project)
      in_dry_run_transaction { move_into!(analysis, report) }
      report.to_h
    end

    private

    def analyses_of(project)
      Analysis.where(project: project).or(Analysis.where(phase: project.phases)).order(:created_at)
    end

    def move_into!(analysis, report)
      created_topics = []

      ActiveRecord::Base.transaction do
        analysis.tags.order(:created_at).each do |tag|
          if MOVED_TYPES.include?(tag.tag_type)
            created_topics << move_tag!(tag, analysis.source_project, report)
          else
            report.add_skipped(tag.tag_type)
          end
        end
      end

      log_created(created_topics.compact) if !dry_run?
    end

    # Returns the project tag when this created it.
    def move_tag!(tag, project, report)
      topic, outcome = project_tag_for(project, project_tag_name(tag))
      report.add_tag(topic, outcome: outcome, taggings_copied: copy_taggings!(tag, topic, project))
      topic if topic.previously_new_record?
    end

    # The project tag an analysis tag's taggings go onto, and how it was found:
    # :merged into an internal tag of the same name, :created, or
    # :kept_separate from a public tag of the same name. Copying taggings onto
    # a public tag would show it to residents on those inputs, so they go onto
    # an internal "<name> (AI analysis)" tag instead, reused on a rerun.
    def project_tag_for(project, name)
      existing = find_topic(project, name)
      return [existing, :merged] if existing && !existing.publicly_visible?
      return [create_topic!(project, name), :created] if !existing

      separate_name = "#{name} (AI analysis)"
      separate = find_topic(project, separate_name)
      separate = nil if separate&.publicly_visible?
      [separate || create_topic!(project, separate_name), :kept_separate]
    end

    # OPEN QUESTION: the analyses of a survey's questions each have their own
    # tags. Tags of the same name are merged into one project tag, whichever
    # question they came from. To keep them apart, prefix the name with the
    # question title here (tag.analysis.main_custom_field).
    def project_tag_name(tag)
      tag.name
    end

    # Matched on any of the tag's titles: an analysis tag has a name, not a
    # locale. Only top-level tags, as when a manager adds a tag.
    def find_topic(project, name)
      project.input_topics.roots.find do |topic|
        topic.title_multiloc.values.any? { |title| title.to_s.casecmp?(name) }
      end
    end

    # Internal, as the analysis tags were only seen by managers: a manager
    # makes it public.
    def create_topic!(project, name)
      locale = AppConfiguration.instance.settings('core', 'locales').first
      project.input_topics.create!(title_multiloc: { locale => name }, description_multiloc: {}, internal: true)
    end

    # Inputs moved to another project since keep their analysis tag only.
    def copy_taggings!(tag, topic, project)
      input_ids = project.ideas.where(id: tag.taggings.select(:input_id)).pluck(:id)
      new_ids = input_ids - IdeasInputTopic.where(input_topic: topic, idea_id: input_ids).pluck(:idea_id)

      new_ids.each_slice(500) do |ids|
        IdeaTagsService.new.update!(project.ideas.where(id: ids).to_a, add_topic_ids: [topic.id])
      end

      new_ids.size
    end

    def in_dry_run_transaction(&)
      return yield if !dry_run?

      ActiveRecord::Base.transaction do
        yield
        raise ActiveRecord::Rollback
      end
    end

    def log_created(topics)
      topics.each { |topic| SideFxInputTopicService.new.after_create(topic, nil) }
    end
  end
end
