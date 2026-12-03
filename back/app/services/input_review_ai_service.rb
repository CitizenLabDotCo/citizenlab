# frozen_string_literal: true

# Reads a review item's message with AI: matches it to the survey's questions,
# or lists the contributions in it (see InputReviewItem). Each proposal keeps
# the passages of the message it came from, as character ranges (`spans`).
# The message only goes to the LLM chosen for reading forms, and is never
# logged.
class InputReviewAIService
  CONFIDENCES = %w[high medium low none].freeze
  MAX_CONTRIBUTIONS = 20

  def initialize(item)
    @item = item
    @multiloc_service = MultilocService.new
  end

  def execute
    return if !@item.pending?

    @item.update!(ai_status: 'in_progress')
    result = @item.matches_answers? ? match_answers : propose_contributions
    @item.update!(ai_status: 'succeeded', ai_result: result)
  rescue StandardError => e
    ErrorReporter.report(e)
    @item.update!(ai_status: 'failed', ai_result: {}) if @item.reload.pending?
  end

  private

  # { 'title', 'answers' => { key => value }, 'confidence' => { key => level },
  # 'spans' }, with a level for every question. Answers that do not fit their
  # question are left out, with their passages, so the manager starts from
  # valid answers only.
  def match_answers
    prompt = Analysis::LLM::Prompt.new.fetch(
      'input_review_answers',
      survey_title: phase_title,
      channel: @item.channel,
      questions: answer_fields.fields.map { |field| question_for_prompt(field) },
      message: @item.raw_text
    )
    response = parse_json(llm.chat(prompt))

    answers = valid_answers(response['answers'])
    confidence = answer_fields.keys.index_with do |key|
      level = response.dig('confidence', key)
      answers.key?(key) && CONFIDENCES.include?(level) ? level : 'none'
    end
    quotes = response['quotes'].is_a?(Hash) ? response['quotes'].slice(*answers.keys).values.flatten : []
    {
      'title' => title_of(response),
      'answers' => answers,
      'confidence' => confidence,
      'spans' => quote_locator.spans(quotes)
    }
  end

  def valid_answers(answers)
    return {} if !answers.is_a?(Hash)

    answers.slice(*answer_fields.keys).compact.select do |key, value|
      answer_fields.validate!({ key => value })
      true
    rescue ApiError
      false
    end
  end

  def question_for_prompt(field)
    {
      key: field.key,
      type: field.input_type,
      title: @multiloc_service.t(field.title_multiloc),
      options: field.options.to_h { |option| [option.key, @multiloc_service.t(option.title_multiloc)] },
      maximum: field.maximum
    }
  end

  # { 'title', 'contributions' => [{ 'title', 'text', 'author_label', 'spans' }] }
  def propose_contributions
    prompt = Analysis::LLM::Prompt.new.fetch(
      'input_review_contributions',
      group_chat: @item.group_chat?,
      channel: @item.channel,
      project_title: @multiloc_service.t(@item.phase.project.title_multiloc),
      phase_title:,
      message: @item.raw_text
    )
    response = parse_json(llm.chat(prompt))
    contributions = Array.wrap(response['contributions'])

    proposed = contributions.filter_map do |contribution|
      next if !contribution.is_a?(Hash) || contribution['text'].blank?

      {
        'title' => contribution['title'].to_s.squish.truncate(120).presence || contribution['text'].to_s.squish.truncate(80),
        'text' => contribution['text'].to_s.strip.truncate(2000),
        'author_label' => contribution['author_label'].to_s.squish.truncate(80),
        'spans' => quote_locator.spans(contribution['quotes'])
      }
    end
    { 'title' => title_of(response), 'contributions' => proposed.first(MAX_CONTRIBUTIONS) }
  end

  def title_of(response)
    response['title'].to_s.squish.truncate(80)
  end

  def quote_locator
    @quote_locator ||= InputReviewQuoteLocator.new(@item.raw_text)
  end

  # Models are asked for JSON only, but some wrap it in a code block.
  def parse_json(response)
    return response if response.is_a?(Hash)

    json = response.to_s[/\{.*\}/m]
    raise ParseError if json.nil?

    parsed = JSON.parse(json)
    raise ParseError if !parsed.is_a?(Hash)

    parsed
  rescue JSON::ParserError
    # The parser's message quotes the response, which can quote the message.
    raise ParseError
  end

  def answer_fields
    @answer_fields ||= ManagerAnswerFields.new(@item.phase.pmethod.custom_form)
  end

  def phase_title
    @multiloc_service.t(@item.phase.title_multiloc)
  end

  def llm
    @llm ||= LLMSelector.new.llm_class_for_use_case('form_sync').new
  end

  class ParseError < StandardError
    def initialize(msg = 'The AI response was not the expected JSON')
      super
    end
  end
end
