# frozen_string_literal: true

module Analysis
  # Auto-tags inputs of a phase from the input manager, with the auto-tagging
  # methods of the AI analysis. The method runs as an auto-tagging task on the
  # phase's main analysis, as in the AI analysis screen. Its taggings are then
  # copied onto the project tags of the same name, or new internal ones (see
  # ProjectTagFinder), marked as auto tags with the method's name. Tags are applied straight away, with no review.
  #
  # Sentiment, language and controversial are not tags: they are written onto
  # the inputs' attributes instead (InputAttributeWriter).
  #
  # Running a method again on the same inputs replaces the auto tags it gave
  # them before, on the project tags and on the analysis. Manual tags, and the
  # auto tags of other methods, stay. When the method fails partway, the inputs
  # it got through get their new auto tags, and the others keep their old ones
  # on the project tags.
  class AutoTagService
    # Methods that classify the inputs into tags the manager picked.
    LABEL_METHODS = %w[label_classification few_shot_classification].freeze

    # `topics`: the project tags to classify into, for the label methods.
    def self.start!(phase:, user:, auto_tagging_method:, input_ids:, analysis:, topics: [])
      run = ActiveRecord::Base.transaction do
        tags = topics.map { |topic| analysis_tag_for(analysis, topic) }
        add_examples!(tags, topics, analysis) if auto_tagging_method == 'few_shot_classification'

        task = AutoTaggingTask.create!(
          analysis:,
          auto_tagging_method:,
          filters: { input_ids: },
          tags_ids: LABEL_METHODS.include?(auto_tagging_method) ? tags.map(&:id) : nil
        )
        AutoTagRun.create!(phase:, user:, background_task: task)
      end

      SideFxBackgroundTaskService.new.after_create(run.background_task, user)
      AutoTagJob.perform_later(run)
      run
    end

    # A tag of another type with the same name is refused first (name_taken?).
    def self.analysis_tag_for(analysis, topic)
      Tag.find_or_create_by!(analysis:, tag_type: 'custom', name: analysis_tag_name(topic))
    end

    # By label and by example classify into the analysis's own tags only, as on
    # the AI analysis screen, and an analysis has one tag per name. So a tag
    # whose name an AI-made tag of the analysis already has can't take part.
    def self.name_taken?(analysis, topics)
      Tag.where(analysis:, name: topics.map { |topic| analysis_tag_name(topic) }).where.not(tag_type: 'custom').exists?
    end

    def self.analysis_tag_name(topic)
      MultilocService.new.t(topic.title_multiloc)
    end

    # The examples of "by example" are the inputs a manager tagged by hand.
    def self.add_examples!(tags, topics, analysis)
      tags.zip(topics).each do |tag, topic|
        input_ids = topic.ideas_input_topics.by_people.where(idea_id: analysis.inputs.select(:id)).pluck(:idea_id)
        (input_ids - tag.taggings.pluck(:input_id)).each { |input_id| Tagging.create!(tag:, input_id:) }
      end
    end

    def initialize(run)
      @run = run
      @task = run.background_task
    end

    def execute
      @run.update!(status: 'in_progress')
      remove_previous_taggings!
      method = AutoTaggingMethod::Base.for_auto_tagging_method(auto_tagging_method, @task)
      method.execute

      failed = @task.reload.state == 'failed'
      done_ids = failed ? method.done_input_ids.to_a : @run.input_ids
      @run.update!(
        status: failed ? 'failed' : 'succeeded',
        tags_count: apply!(done_ids),
        done_count: done_ids.size
      )
    rescue StandardError => e
      ErrorReporter.report(e)
      @run.update!(status: 'failed')
    end

    private

    def auto_tagging_method
      @task.auto_tagging_method
    end

    # The method finds the taggings it made before and would keep them, so
    # they go first. Its project tags go when its new taggings are copied.
    def remove_previous_taggings!
      previous_tasks = AutoTaggingTask.where(analysis: @task.analysis, auto_tagging_method:).where.not(id: @task.id)
      Tagging.where(input_id: @run.input_ids, background_task_id: previous_tasks.select(:id)).delete_all
    end

    # Returns the number of project tags applied.
    def apply!(input_ids)
      return copy_taggings!(input_ids) if InputAttributeWriter::METHODS.exclude?(auto_tagging_method)

      ActiveRecord::Base.transaction do
        # Left by runs from before these were attributes.
        IdeasInputTopic.where(idea_id: input_ids, auto_tagging_method:).delete_all
        InputAttributeWriter.new.write_task!(@task, input_ids)
      end
      0
    end

    # Replaces the method's project tags on the given inputs with its new
    # taggings.
    def copy_taggings!(input_ids)
      finder = ProjectTagFinder.new(@run.project)

      ActiveRecord::Base.transaction do
        IdeasInputTopic.where(idea_id: input_ids, auto_tagging_method:).delete_all
        @task.taggings.where(input_id: input_ids).includes(:tag).group_by(&:tag).count do |tag, taggings|
          topic, = finder.find_or_create(tag.name)
          SideFxInputTopicService.new.after_create(topic, @run.user) if topic.previously_new_record?
          idea_ids = @run.project.ideas.where(id: taggings.map(&:input_id)).pluck(:id)
          tagged_ids = IdeasInputTopic.where(input_topic: topic, idea_id: idea_ids).pluck(:idea_id)
          (idea_ids - tagged_ids).each do |idea_id|
            IdeasInputTopic.create!(idea_id:, input_topic: topic, auto_tagging_method:)
          end
          idea_ids.any?
        end
      end
    end
  end
end
