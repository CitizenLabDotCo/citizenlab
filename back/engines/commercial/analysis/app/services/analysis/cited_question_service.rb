# frozen_string_literal: true

module Analysis
  # Answers a manager's question about the inputs stored on the question,
  # citing the inputs the answer is based on. The prompt numbers the inputs;
  # the numbers the LLM cites become input ids, written as `[<id>]` like the
  # answers of the AI analysis screens. Numbers that were not sent are
  # dropped. The input text only goes to the LLM chosen for summarization,
  # and neither the prompt nor the input text is stored.
  class CitedQuestionService
    Q_AND_A_METHOD = 'cited_llm'
    # Like asking more inputs than fit in a prompt, a shortcut that keeps the
    # answer quick: the most recent inputs that match the list's filters.
    MAX_INPUTS = 500
    # Each answer is cut to this many characters, shorter when the prompt
    # would not fit the LLM's context window otherwise.
    TRUNCATIONS = [600, 300, 150].freeze
    TOKENS_FOR_RESPONSE = 2_000
    # A cautious guess, as not every LLM can count its tokens.
    CHARS_PER_TOKEN = 3
    CITATION = /[ \t]*\[#?\d+(?:\s*,\s*#?\d+)*\]/

    class TooManyInputsError < StandardError; end

    # Replaces the numbers cited as `[3]` or `[3, 7]` by the ids of the inputs
    # sent with those numbers. `numbered_ids` holds those ids, numbered from 1.
    def self.cite(text, numbered_ids)
      text.gsub(CITATION) do |citation|
        ids = citation.scan(/\d+/).filter_map { |number| numbered_ids[number.to_i - 1] if number.to_i >= 1 }.uniq
        ids.empty? ? '' : " #{ids.map { |id| "[#{id}]" }.join(' ')}"
      end
    end

    def initialize(question, phase:, locale:)
      @question = question
      @phase = phase
      @locale = locale
    end

    def execute
      task.set_in_progress!
      answer = I18n.with_locale(@locale) { answer_question }
      @question.update!(answer:)
      task.set_succeeded!
    rescue StandardError => e
      ErrorReporter.report(e)
      task.set_failed!(e)
    end

    private

    def answer_question
      inputs = written_inputs
      prompt = TRUNCATIONS.lazy.map { |truncate| prompt(inputs, truncate) }.find { |text| fits?(text) }
      raise TooManyInputsError if !prompt

      self.class.cite(llm.chat(prompt).to_s.strip, inputs.map(&:id))
    end

    # The stored inputs, most recent first, leaving out those that are gone or
    # have nothing to read.
    def written_inputs
      input_ids = @question.inputs_ids || []
      Idea.where(id: input_ids).index_by(&:id).values_at(*input_ids).compact
        .reject { |input| input_to_text.formatted(input).strip.blank? }
    end

    def prompt(inputs, truncate)
      LLM::Prompt.new.fetch(
        'cited_q_and_a',
        project_title: MultilocService.new.t(@phase.project.title_multiloc),
        question: @question.question,
        language: Locale.new(@locale).language_copy,
        inputs: inputs.map { |input| input_to_text.formatted(input, truncate_values: truncate) }
      )
    end

    def fits?(prompt)
      (prompt.size / CHARS_PER_TOKEN) + TOKENS_FOR_RESPONSE <= llm.usable_context_window
    end

    def input_to_text
      @input_to_text ||= InputToText.new(IdeaCustomFieldsService.new(@phase.pmethod.custom_form).submittable_fields)
    end

    def task
      @question.background_task
    end

    def llm
      @llm ||= LLMSelector.new.llm_class_for_use_case('sensemaking_summarization').new
    end
  end
end
