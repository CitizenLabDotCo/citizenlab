# frozen_string_literal: true

require 'parallel'

module Analysis
  # Works out a tag suggestion run: which of the project's tags fit each input
  # and, when the run allows it, which new tags would cover the rest. The input
  # text only goes to the LLM chosen for auto-tagging; the run keeps ids and
  # tag names.
  class TagSuggestionService
    MAX_NEW_TAGS = 8
    INPUTS_PER_PROMPT = 20
    THREADS = 4
    WRITTEN_INPUT_TYPES = %w[text text_multiloc multiline_text multiline_text_multiloc html html_multiloc].freeze

    def initialize(run)
      @run = run
      @multiloc_service = MultilocService.new
    end

    def execute
      @run.update!(status: 'in_progress')
      suggestions = I18n.with_locale(@run.locale) { suggest }
      @run.update!(status: 'succeeded', suggestions:)
    rescue StandardError => e
      ErrorReporter.report(e)
      @run.update!(status: 'failed')
    end

    # { input_id => its first written answer, shortened }: an idea's title, or
    # what a respondent wrote. Choice answers repeat across responses, so
    # they only stand in when nothing was written.
    def input_titles(input_ids)
      written, chosen = fields.partition { |field| field.input_type.in?(WRITTEN_INPUT_TYPES) }
      input_to_text = InputToText.new(written + chosen)
      Idea.where(id: input_ids).to_h do |input|
        first_answer = input_to_text.execute(input).values.first
        [input.id, first_answer.to_s.squish.truncate(120)]
      end
    end

    private

    def suggest
      texts = input_texts
      topics = project.input_topics.order(:lft).to_a
      existing_names = topics.map { |topic| @multiloc_service.t(topic.title_multiloc) }
      new_names = @run.suggest_new_tags && texts.any? ? propose_new_tags(texts, existing_names) : []

      tag_names = existing_names + new_names
      return [] if tag_names.empty? || texts.empty?

      chosen = classify(texts, tag_names)
      existing_groups(topics, chosen) + new_groups(new_names, existing_names.size, chosen)
    end

    # { input_id => text } in the run's order, leaving out inputs that are gone
    # or have no answer to read.
    def input_texts
      inputs = Idea.where(id: @run.input_ids).index_by(&:id).values_at(*@run.input_ids).compact
      input_to_text = InputToText.new(fields)
      inputs.to_h { |input| [input.id, input_to_text.formatted(input, truncate_values: 1000)] }
        .reject { |_id, text| text.strip.blank? }
    end

    def propose_new_tags(texts, existing_names)
      inputs_text = InputToText.new(fields).format_all(Idea.where(id: texts.keys), truncate_values: 300, shorten_labels: true)
      prompt = LLM::Prompt.new.fetch(
        'tag_suggestion_new_tags',
        project_title:,
        existing_tags: existing_names,
        max_tags: MAX_NEW_TAGS,
        language: Locale.new(@run.locale).language_copy,
        inputs_text:
      )
      parse_new_tags(llm.chat(prompt), existing_names)
    end

    def parse_new_tags(response, existing_names)
      taken = existing_names.map(&:downcase)
      response.to_s.lines
        .map { |line| line.strip.delete_prefix('-').strip }
        .reject { |name| name.blank? || taken.include?(name.downcase) }
        .uniq(&:downcase)
        .first(MAX_NEW_TAGS)
    end

    # { input_id => [tag index] }, with indexes into tag_names.
    def classify(texts, tag_names)
      batches = texts.to_a.each_slice(INPUTS_PER_PROMPT).map do |batch|
        prompt = LLM::Prompt.new.fetch(
          'tag_suggestion_classification',
          project_title:,
          tags: tag_names,
          inputs: batch.map(&:last)
        )
        [batch.map(&:first), prompt]
      end

      # Build the LLM before the threads start: they cannot read the tenant settings.
      chat_llm = llm
      results = Parallel.map(batches, in_threads: THREADS) do |input_ids, prompt|
        parse_classification(chat_llm.chat(prompt), input_ids, tag_names.size)
      end
      results.reduce({}, :merge)
    end

    # Lines look like `3: 1, 4` or `3: none`. Numbers out of range are ignored.
    def parse_classification(response, input_ids, tags_count)
      response.to_s.lines.each_with_object({}) do |line, chosen|
        match = line.strip.match(/\A\D*?(\d+)\s*:(.*)\z/)
        next if !match

        number = match[1].to_i
        input_id = input_ids[number - 1] if number >= 1
        next if !input_id

        tag_indexes = match[2].scan(/\d+/).map { |tag_number| tag_number.to_i - 1 }
        chosen[input_id] = tag_indexes.select { |index| index.between?(0, tags_count - 1) }.uniq
      end
    end

    # Inputs that already have a tag are not suggested for it again.
    def existing_groups(topics, chosen)
      tagged = IdeasInputTopic.where(idea_id: chosen.keys).pluck(:idea_id, :input_topic_id).to_set
      groups = topics.each_with_index.map do |topic, index|
        input_ids = chosen.select { |id, indexes| indexes.include?(index) && tagged.exclude?([id, topic.id]) }.keys
        { 'topic_id' => topic.id, 'input_ids' => input_ids }
      end
      sort_groups(groups)
    end

    def new_groups(new_names, offset, chosen)
      groups = new_names.each_with_index.map do |name, index|
        input_ids = chosen.select { |_id, indexes| indexes.include?(offset + index) }.keys
        { 'name' => name, 'input_ids' => input_ids }
      end
      sort_groups(groups)
    end

    def sort_groups(groups)
      groups.reject { |group| group['input_ids'].empty? }.sort_by { |group| -group['input_ids'].size }
    end

    def fields
      @fields ||= begin
        form = @run.phase.pmethod.custom_form
        IdeaCustomFieldsService.new(form).submittable_fields.reject { |field| field.code == 'topic_ids' }
      end
    end

    def project
      @run.project
    end

    def project_title
      @multiloc_service.t(project.title_multiloc)
    end

    def llm
      @llm ||= LLMSelector.new.llm_class_for_use_case('sensemaking_auto_tagging').new
    end
  end
end
