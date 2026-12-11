# frozen_string_literal: true

module ReportBuilder
  module Composition
    # Finds the sentences in a piece of report text that claim more than a count
    # does: a quantity in words, a share in words, a cause.
    #
    # These are the claims readers checked against the data and found wrong: "most"
    # for 45 of 100, "several" for one, a peak explained by an event nobody held. A
    # word list cannot tell a wrong one from a right one, so it only says which
    # sentences to hold against the numbers.
    #
    # Word lists per language, since a report is written in the platform's own. A
    # language without a list is not checked.
    class WordingCheck
      # A quantity nobody counted. Fine next to its count, so only flagged in a
      # sentence that has no figure at all.
      VAGUE = {
        'en' => /\b(?:several|many|numerous|few|dozens|a number of|widespread|frequently|often|rarely|commonly)\b/i,
        'nl' => /\b(?:verschillende|meerdere|veel|vele|talrijke|weinig|tientallen|een aantal|vaak|zelden|regelmatig)\b/i,
        'fr' => /\b(?:plusieurs|beaucoup|nombreux|nombreuses|peu de|des dizaines|souvent|rarement|fréquemment)\b/i,
        'de' => /\b(?:mehrere|viele|zahlreiche|wenige|dutzende|eine reihe|häufig|oft|selten)\b/i
      }.freeze

      # A share stated in words. Flagged even with figures beside it: the figures
      # are what it has to be held against.
      SHARE = {
        'en' => /\b(?:majority|most (?:respondents|participants|people|residents|voters|of)|two[- ]thirds|three[- ]quarters|half of|twice|double|dominant|predominantly|overwhelming(?:ly)?|vast)\b/i,
        'nl' => /\b(?:meerderheid|de meeste|merendeel|twee derde|driekwart|de helft|twee keer|dubbel|overgrote|dominante?|overwegend)\b/i,
        'fr' => /\b(?:majorité|la plupart|deux tiers|trois quarts|la moitié|deux fois|le double|dominante?|écrasante)\b/i,
        'de' => /\b(?:mehrheit|die meisten|zwei drittel|drei viertel|die hälfte|doppelt|zweimal|überwiegend|dominante?)\b/i
      }.freeze

      # An explanation of why the numbers are what they are.
      CAUSE = {
        'en' => /\b(?:because of|due to|thanks to|driven by|as a result of|reflect(?:s|ing)|suggest(?:s|ing)|points? to|explained by|coincid\w+ with|on-site|in person)\b/i,
        'nl' => /\b(?:vanwege|als gevolg van|dankzij|door de|wijst op|weerspiegelt|verklaard door|valt samen met|ter plaatse)\b/i,
        'fr' => /\b(?:à cause de|en raison de|grâce à|reflète|suggère|s'explique par|coïncide avec|sur place)\b/i,
        'de' => /\b(?:aufgrund|wegen|dank|infolge|spiegelt|deutet auf|erklärt sich|fällt zusammen mit|vor ort)\b/i
      }.freeze

      # More than this and the note is a second report.
      MAX_SENTENCES = 6

      def initialize(locale)
        @language = locale.to_s.downcase.split(/[-_]/).first
      end

      # @param texts [Array<String>] plain report text.
      # @return [Hash{Symbol => Array<String>}] the sentences to check, by what
      #   they claim: +:quantity+ or +:cause+. Empty when there are none.
      def loose(texts)
        sentences = texts.flat_map { |text| text.split(/(?<=[.!?])\s+|\n/) }.uniq

        {
          quantity: sentences.select { |sentence| quantity?(sentence) },
          cause: sentences.select { |sentence| matches?(CAUSE, sentence) }
        }.transform_values { |found| found.first(MAX_SENTENCES) }.reject { |_, found| found.empty? }
      end

      private

      def quantity?(sentence)
        matches?(SHARE, sentence) || (matches?(VAGUE, sentence) && !sentence.match?(/\d/))
      end

      def matches?(words, sentence)
        words[@language]&.match?(sentence) || false
      end
    end
  end
end
