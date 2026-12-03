# frozen_string_literal: true

module Analysis
  # Auto-tags inputs of a phase from the input manager, with the auto-tagging
  # methods of the AI analysis. The method runs as an auto-tagging task on the
  # phase's main analysis, as in the AI analysis screen. Its taggings are then
  # copied onto internal project tags (see InternalTagFinder), marked as auto
  # tags with the method's name. Tags are applied straight away, with no review.
  #
  # Running a method again on the same inputs replaces the auto tags it gave
  # them before, on the project tags and on the analysis. Manual tags, and the
  # auto tags of other methods, stay.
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

    def self.analysis_tag_for(analysis, topic)
      Tag.find_or_create_by!(analysis:, tag_type: 'custom', name: MultilocService.new.t(topic.title_multiloc))
    end

    # The examples of "by example" are the inputs a manager tagged by hand.
    def self.add_examples!(tags, topics, analysis)
      tags.zip(topics).each do |tag, topic|
        input_ids = topic.ideas_input_topics.where(auto_tagging_method: nil).where(idea_id: analysis.inputs.select(:id)).pluck(:idea_id)
        (input_ids - tag.taggings.pluck(:input_id)).each { |input_id| Tagging.create!(tag:, input_id:) }
      end
    end

    def initialize(run)
      @run = run
      @task = run.background_task
    end

    def execute
      @run.update!(status: 'in_progress')
      remove_previous_auto_tags!
      @task.execute

      if @task.reload.state == 'failed'
        @run.update!(status: 'failed')
      else
        @run.update!(status: 'succeeded', tags_count: copy_taggings!)
      end
    rescue StandardError => e
      ErrorReporter.report(e)
      @run.update!(status: 'failed')
    end

    private

    def auto_tagging_method
      @task.auto_tagging_method
    end

    def remove_previous_auto_tags!
      previous_tasks = AutoTaggingTask.where(analysis: @task.analysis, auto_tagging_method:).where.not(id: @task.id)
      Tagging.where(input_id: @run.input_ids, background_task_id: previous_tasks.select(:id)).delete_all
      IdeasInputTopic.where(idea_id: @run.input_ids, auto_tagging_method:).delete_all
    end

    # Returns the number of project tags applied.
    def copy_taggings!
      finder = InternalTagFinder.new(@run.project)

      ActiveRecord::Base.transaction do
        @task.taggings.includes(:tag).group_by(&:tag).count do |tag, taggings|
          topic, = finder.find_or_create(tag.name)
          SideFxInputTopicService.new.after_create(topic, @run.user) if topic.previously_new_record?
          input_ids = @run.project.ideas.where(id: taggings.map(&:input_id)).pluck(:id)
          tagged_ids = IdeasInputTopic.where(input_topic: topic, idea_id: input_ids).pluck(:idea_id)
          (input_ids - tagged_ids).each do |idea_id|
            IdeasInputTopic.create!(idea_id:, input_topic: topic, auto_tagging_method:)
          end
          input_ids.any?
        end
      end
    end
  end
end
