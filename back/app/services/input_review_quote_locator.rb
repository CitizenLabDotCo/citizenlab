# frozen_string_literal: true

# Finds the passages AI quoted from a review item's message, as character
# ranges [start, end) of the message, so managers see where each proposal
# comes from. Quotes are matched exactly first, then ignoring case and
# differences in whitespace. Quotes that are not in the message are dropped:
# they are AI's words, not the citizen's.
class InputReviewQuoteLocator
  MIN_LENGTH = 3

  def initialize(text)
    @text = text.to_s
  end

  # Sorted ranges, with overlapping ones merged.
  def spans(quotes)
    found = Array.wrap(quotes).filter_map { |quote| locate(quote) }.sort
    found.each_with_object([]) do |(first, last), merged|
      if merged.any? && first <= merged.last[1]
        merged.last[1] = [merged.last[1], last].max
      else
        merged << [first, last]
      end
    end
  end

  private

  def locate(quote)
    return if !quote.is_a?(String)

    quote = quote.strip
    return if quote.length < MIN_LENGTH

    start = @text.index(quote)
    return [start, start + quote.length] if start

    pattern = Regexp.new(quote.split(/\s+/).map { |word| Regexp.escape(word) }.join('\s+'), Regexp::IGNORECASE)
    match = @text.match(pattern)
    [match.begin(0), match.end(0)] if match
  end
end
