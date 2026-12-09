# frozen_string_literal: true

module Analysis
  # Copies the tags managers made in the AI analysis screen, and their
  # taggings, onto the project's tags, so they show in the input manager. Runs
  # when a platform gets the redesigned back office, which has no AI analysis
  # screen (PlatformTagMoveJob), or by hand: see the single_use rake task.
  #
  # The project's tag of the same name is reused, whether residents see it or
  # not (see ProjectTagFinder); otherwise an internal tag is made. The taggings
  # it adds count as made by AI, so residents never see them, even on a tag
  # they see.
  #
  # Each tagging it adds records where it came from (MovedTagging), so a move
  # can be explained and undone (ProjectTagMoveUndoer).
  #
  # Safe to run twice: a tagging the input already has is not added again. It
  # only adds project tags and taggings: the analysis and its tags stay as they
  # are, so the report builder and Insights keep reading them, and the filters
  # of their saved summaries and questions keep pointing at the analysis tags.
  class ProjectTagMover
    # Of the other types, platform_topic tags already are project tags, and
    # sentiment, language and controversial tags become input attributes
    # (InputAttributeWriter). The rest are skipped.
    MOVED_TYPES = %w[custom nlp_topic].freeze
    # The auto-tagging method of the taggings it adds. Not one of the methods
    # Auto-tag runs, so running Auto-tag again leaves them alone.
    AUTO_TAGGING_METHOD = 'analysis'
    # Above this, a run moves the analysis in a background job, so one large
    # analysis doesn't hold up the others.
    JOB_TAGGINGS_COUNT = 5_000

    # Projects with an analysis of their own or of one of their phases.
    def self.projects
      Project.where(id: Analysis.select(:project_id))
        .or(Project.where(id: Phase.where(id: Analysis.select(:phase_id)).select(:project_id)))
    end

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
        report.add_attributes(InputAttributeWriter.new.write_tags!(analysis, analysis.source_project))

        analysis.tags.where.not(tag_type: InputAttributeWriter::METHODS).order(:created_at).each do |tag|
          if MOVED_TYPES.exclude?(tag.tag_type)
            report.add_skipped(tag.tag_type)
          elsif !analysis.source_project.ideas.exists?(id: tag.taggings.select(:input_id))
            # Nothing to copy, and a project tag made for it could not be undone.
            report.add_skipped('empty')
          else
            created_topics << move_tag!(tag, analysis.source_project, report)
          end
        end
      end

      log_created(created_topics.compact) if !dry_run?
    end

    # Returns the project tag when this created it.
    def move_tag!(tag, project, report)
      # The analyses of a survey's questions each have their own tags. Tags of
      # the same name go onto one project tag, whichever question they came
      # from: the MovedTagging records keep the question.
      topic, outcome = ProjectTagFinder.new(project).find_or_create(tag.name)
      report.add_tag(topic, outcome: outcome, taggings_added: copy_taggings!(tag, topic, project, created: outcome == :created))
      topic if topic.previously_new_record?
    end

    # Inputs moved to another project since keep their analysis tag only. A
    # tagging the input already has, set by a person or by AI, stays as it is.
    def copy_taggings!(tag, topic, project, created:)
      input_ids = project.ideas.where(id: tag.taggings.select(:input_id)).pluck(:id)
      new_ids = input_ids - IdeasInputTopic.where(input_topic: topic, idea_id: input_ids).pluck(:idea_id)

      # A tagging on an input that has one of the tag's children is dropped
      # (IdeasInputTopic#enfore_clean_topic_hierarchy).
      new_ids.count do |idea_id|
        tagging = IdeasInputTopic.create!(idea_id:, input_topic: topic, auto_tagging_method: AUTO_TAGGING_METHOD)
        next false if tagging.destroyed?

        MovedTagging.create!(
          ideas_input_topic: tagging,
          tag:,
          analysis: tag.analysis,
          custom_field_id: tag.analysis.main_custom_field_id,
          input_topic_created: created
        )
      end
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
