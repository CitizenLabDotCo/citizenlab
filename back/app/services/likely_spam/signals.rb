# frozen_string_literal: true

module LikelySpam
  # Simple rules that make an input likely spam, each one a reason a manager
  # can understand without knowing how it was found:
  # - duplicate: the same text as an earlier input in the same phase.
  # - burst: one of many inputs with the same text, or with no answers at all,
  #   sent within a few minutes of each other.
  # - gibberish: a short text of random letters.
  # - links: a text that is mostly links.
  module Signals
    BURST_SIZE = 5
    BURST_WINDOW = 10.minutes
    MIN_DUPLICATE_LENGTH = 15
    MAX_GIBBERISH_LENGTH = 100
    MIN_GIBBERISH_LETTERS = 6
    URL = %r{(?:https?://|www\.)\S+}i
    KEYBOARD_ROWS = %w[qwertyuiop asdfghjkl zxcvbnm].freeze

    module_function

    def reasons(text, duplicate:, burst:)
      [
        ('duplicate' if duplicate),
        ('burst' if burst),
        ('gibberish' if gibberish?(text)),
        ('links' if mostly_links?(text))
      ].compact
    end

    def burst?(inputs_in_window)
      inputs_in_window >= BURST_SIZE
    end

    def mostly_links?(text)
      urls = text.scan(URL)
      return false if urls.empty?

      rest = text.gsub(URL, '')
      rest.scan(/\p{L}+/).size < 3 || urls.sum(&:length) > rest.strip.length
    end

    # Only texts in the Latin alphabet are checked: the letter rules don't
    # carry over to other scripts.
    def gibberish?(text)
      text = text.gsub(URL, '')
      return false if text.length > MAX_GIBBERISH_LENGTH

      letters = text.downcase.scan(/\p{L}/)
      latin = letters.grep(/[a-z]/)
      return false if latin.size < MIN_GIBBERISH_LETTERS || latin.size < letters.size

      too_few_vowels?(latin) || one_keyboard_row?(latin) || text.match?(/(\p{L})\1{4,}/)
    end

    def too_few_vowels?(letters)
      letters.count { it.match?(/[aeiouy]/) } < letters.size * 0.1
    end

    # Like "asdfasdf" or "qwerqwer": too long to be a word typed on one row.
    def one_keyboard_row?(letters)
      letters.size >= 8 && KEYBOARD_ROWS.any? { |row| letters.all? { row.include?(it) } }
    end
  end
end
