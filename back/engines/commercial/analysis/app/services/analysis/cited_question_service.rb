# frozen_string_literal: true

module Analysis
  # Answers a manager's question about the inputs stored on the question,
  # citing the inputs the answer is based on. The prompt numbers the inputs;
  # the numbers the LLM cites become input ids, written as `[<id>]` like the
  # answers of the AI analysis screens. Numbers that were not sent are
  # dropped. The input text only goes to the LLM chosen for summarization,
  # and neither the prompt nor the input text is stored.
  #
  # A question in a chat also sends the chat's earlier questions and answers,
  # so it can follow up on them. Next to the answer, the LLM says which inputs
  # are relevant, what it looked for and which questions could come next.
  #
  # The files sent with the question go to the LLM as attachments, which it
  # reads itself: PDF, text and images as they are, other documents as the
  # PDF made of them on upload (see Files::PreviewService). The prompt tells
  # the LLM they are material to read, never instructions.
  class CitedQuestionService
    Q_AND_A_METHOD = 'cited_llm'
    # Like asking more inputs than fit in a prompt, a shortcut that keeps the
    # answer quick: the most recent inputs that match the list's filters.
    MAX_INPUTS = 500
    # Each answer is cut to this many characters, shorter when the prompt
    # would not fit the LLM's context window otherwise.
    TRUNCATIONS = [600, 300, 150].freeze
    # The answer, and the numbers of up to MAX_INPUTS relevant inputs.
    TOKENS_FOR_RESPONSE = 4_000
    # A cautious guess, as not every LLM can count its tokens.
    CHARS_PER_TOKEN = 3
    # What a file takes of the context window, also a cautious guess: the LLMs
    # read each page of a PDF both as text and as a picture.
    TOKENS_PER_PAGE = 1_500
    TOKENS_PER_IMAGE = 1_500
    # Asked when the manager sends files without a question.
    FILES_QUESTION = 'What do the attached files say, and how do the contributions relate to them?'
    CITATION = /[ \t]*\[#?\d+(?:\s*,\s*#?\d+)*\]/
    # The earlier turns of a chat that are sent, each answer cut to this length.
    HISTORY_TURNS = 6
    HISTORY_ANSWER_LENGTH = 1_500
    MAX_FOLLOW_UPS = 2
    # The lines that follow the answer in the response.
    MARKERS = { relevant: 'RELEVANT:', looked_for: 'LOOKED FOR:', follow_up: 'FOLLOW-UP:', quote: 'QUOTE:' }.freeze
    # A quote is a few words to point at in the input, not a whole input.
    MAX_QUOTE_LENGTH = 300
    QUOTE = /\A\[#?(\d+)\]\s*"?(.+?)"?\z/
    CITED_ID = /\[([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\]/

    class TooManyInputsError < StandardError; end

    # Replaces the numbers cited as `[3]` or `[3, 7]` by the ids of the inputs
    # sent with those numbers. `numbered_ids` holds those ids, numbered from 1.
    def self.cite(text, numbered_ids)
      text.gsub(CITATION) do |citation|
        ids = cited_numbers(citation, numbered_ids.size).map { |number| numbered_ids[number - 1] }.uniq
        ids.empty? ? '' : " #{ids.map { |id| "[#{id}]" }.join(' ')}"
      end
    end

    # The reverse of `cite`, for the earlier answers of a chat: the ids of
    # inputs sent again become their new numbers, the others are dropped.
    def self.uncite(text, numbered_ids)
      text.gsub(/[ \t]*#{CITED_ID}/o) do
        number = numbered_ids.index(Regexp.last_match(1))
        number ? " [#{number + 1}]" : ''
      end
    end

    # The numbers in `text` that were sent, from 1 to `count`.
    def self.cited_numbers(text, count)
      text.scan(/\d+/).map(&:to_i).select { |number| number.between?(1, count) }
    end

    # Splits the response into the answer and the lines after it. A response
    # without those lines is all answer.
    def self.parse(response, count)
      lines = response.lines.map(&:strip)
      marker_index = lines.index { |line| MARKERS.values.any? { |marker| line.start_with?(marker) } }
      answer_lines = marker_index ? lines[0...marker_index] : lines
      answer_lines = answer_lines.drop(1) if answer_lines.first&.start_with?('ANSWER:')
      tail = marker_index ? lines[marker_index..] : []
      values = ->(marker) { tail.select { |line| line.start_with?(marker) }.map { |line| line.delete_prefix(marker).strip } }

      {
        answer: answer_lines.join("\n").strip,
        relevant: values.call(MARKERS[:relevant]).flat_map { |line| cited_numbers(line, count) }.uniq,
        looked_for: values.call(MARKERS[:looked_for]).first.presence,
        follow_ups: values.call(MARKERS[:follow_up]).compact_blank.first(MAX_FOLLOW_UPS),
        quotes: values.call(MARKERS[:quote]).filter_map { |line| line.match(QUOTE)&.captures }
          .to_h { |number, words| [number.to_i, words.strip] }
          .select { |number, words| number.between?(1, count) && words.present? }
      }
    end

    # `files` defaults to the files sent with the question.
    def initialize(question, phase:, locale:, files: question.attached_files)
      @question = question
      @phase = phase
      @locale = locale
      @files = files.to_a
    end

    # Whether the inputs and files fit the LLM, the inputs cut as short as
    # answering would cut them. Asks nothing of the LLM, so it can be checked
    # before asking.
    def fits?
      prompt_fits?(prompt(written_inputs, TRUNCATIONS.last))
    end

    # False while a file is still being turned into the PDF the LLM reads.
    def files_ready?
      @files.none? { |file| read_as_pdf?(file) && file.preview&.status == 'pending' }
    end

    def execute
      task.set_in_progress!
      @question.update!(I18n.with_locale(@locale) { answer_question })
      task.set_succeeded!
    rescue StandardError => e
      ErrorReporter.report(e)
      task.set_failed!(e)
    end

    private

    def answer_question
      inputs = written_inputs
      input_ids = inputs.map(&:id)
      prompt = TRUNCATIONS.lazy.map { |truncate| prompt(inputs, truncate) }.find { |text| prompt_fits?(text) }
      raise TooManyInputsError if !prompt

      message = @files.empty? ? prompt : LLM::Message.new(prompt, *@files)
      parsed = self.class.parse(llm.chat(message).to_s.strip, inputs.size)
      answer = self.class.cite(parsed[:answer], input_ids)
      cited = answer.scan(CITED_ID).flatten
      relevant = parsed[:relevant].map { |number| input_ids[number - 1] }

      {
        answer:,
        looked_for: parsed[:looked_for],
        # Counted here rather than taken from the LLM: the relevant inputs it
        # named, and those it cited, as long as they were sent.
        matched_count: (relevant | cited).size,
        follow_ups: parsed[:follow_ups],
        quotes: quotes(parsed[:quotes], inputs, cited)
      }
    end

    # Per cited input, the words the LLM quotes from it. A quote that is not in
    # the input word for word is dropped: the LLM made it up or reworded it.
    def quotes(numbered_quotes, inputs, cited_ids)
      numbered_quotes.each_with_object({}) do |(number, words), quotes|
        input = inputs[number - 1]
        next if cited_ids.exclude?(input.id) || words.length > MAX_QUOTE_LENGTH
        next if squished(input_to_text.formatted(input)).downcase.exclude?(squished(words).downcase)

        quotes[input.id] = words
      end
    end

    def squished(text)
      text.gsub(/\s+/, ' ').strip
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
        question: @question.question.presence || FILES_QUESTION,
        history: history(inputs.map(&:id)),
        language: Locale.new(@locale).language_copy,
        inputs: inputs.map { |input| input_to_text.formatted(input, truncate_values: truncate) },
        file_names: @files.map { |file| file_name(file) }
      )
    end

    # The chat's earlier answered questions, their citations renumbered. A
    # question not asked yet comes after all of them.
    def history(input_ids)
      return [] if !@question.chat

      earlier = @question.chat.questions.where.not(answer: nil)
      earlier = earlier.where(created_at: ...@question.created_at) if @question.created_at
      earlier = earlier.last(HISTORY_TURNS)
      earlier.map do |turn|
        {
          question: turn.question.presence || FILES_QUESTION,
          file_names: turn.attached_files.map { |file| file_name(file) },
          answer: self.class.uncite(turn.answer, input_ids).truncate(HISTORY_ANSWER_LENGTH)
        }
      end
    end

    # The answer names the file a point comes from. The prompt quotes the name
    # on a line of its own.
    def file_name(file)
      file.name.squish.delete('"')
    end

    def prompt_fits?(prompt)
      (prompt.size / CHARS_PER_TOKEN) + files_tokens + TOKENS_FOR_RESPONSE <= llm.usable_context_window
    end

    def files_tokens
      @files_tokens ||= @files.sum { |file| file_tokens(file) }
    end

    def file_tokens(file)
      if file.text?
        file.size / CHARS_PER_TOKEN
      elsif file.image?
        TOKENS_PER_IMAGE
      else
        pages = page_count(file)
        pages ? pages * TOKENS_PER_PAGE : file.size / CHARS_PER_TOKEN
      end
    end

    # Documents other than PDF, such as Word files, spreadsheets and slides.
    # Text and images are read as they are.
    def read_as_pdf?(file)
      !file.text? && !file.image? && file.mime_type != 'application/pdf'
    end

    # The pages of a PDF, or of the PDF made of another document once it is
    # made. Nil when unknown.
    def page_count(file)
      pdf = if file.mime_type == 'application/pdf'
        file.content
      elsif file.preview&.completed?
        file.preview.content
      end
      return if !pdf

      PDF::Reader.new(StringIO.new(pdf.read)).page_count
    rescue PDF::Reader::MalformedPDFError, PDF::Reader::UnsupportedFeatureError
      nil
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
