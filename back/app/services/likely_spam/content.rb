# frozen_string_literal: true

module LikelySpam
  # The parts of an input that the spam signals look at: its free text, and
  # digests to compare it with other inputs without keeping its content.
  # Answers about the respondent (user fields in the form) are left out.
  class Content
    TEXT_INPUT_TYPES = %w[text multiline_text text_multiloc multiline_text_multiloc html html_multiloc].freeze

    attr_reader :text

    def initialize(idea)
      answers = idea.custom_field_answers.reject { |answer| answer.key.start_with?(UserFieldsInFormService.prefix) }
      texts = [idea.title_multiloc, idea.body_multiloc, *answers.select { text_answer?(it) }.map(&:value)]

      @text = texts.flat_map { plain_texts(it) }.join("\n")
      @answers = answers.to_h { [it.key, it.value] }
        .merge('title' => idea.title_multiloc, 'body' => idea.body_multiloc)
        .compact_blank
    end

    # Short texts such as "yes" or "no idea" are often the same by chance, so
    # they have no digest and are never duplicates.
    def text_digest
      normalized = normalize(text)
      digest(normalized) if normalized.length >= Signals::MIN_DUPLICATE_LENGTH
    end

    # nil when the input has no answers at all.
    def answers_digest
      return if @answers.empty?

      digest(@answers.sort.to_h.to_json.then { normalize(it) })
    end

    def empty?
      @answers.empty?
    end

    # What the inputs of a burst have in common: the same text, or no answers
    # at all. Many people picking the same options within minutes is normal,
    # e.g. at an event, so answers picked from options don't count.
    def burst_key
      text_digest || ('empty' if empty?)
    end

    private

    # The _other and _follow_up answers of a question are always free text.
    def text_answer?(answer)
      field = answer.custom_field
      return false if !field

      TEXT_INPUT_TYPES.include?(field.input_type) || answer.key != field.key
    end

    # A text answer is a string, or a multiloc of strings that may hold HTML.
    def plain_texts(value)
      case value
      when Hash then value.values.flat_map { plain_texts(it) }
      when String then [Nokogiri::HTML.fragment(value).text.strip].compact_blank
      else []
      end
    end

    # Case, punctuation and spacing don't make texts different.
    def normalize(text)
      text.downcase.gsub(/[^\p{L}\p{N}]+/, ' ').strip
    end

    def digest(text)
      Digest::SHA256.hexdigest(text)
    end
  end
end
