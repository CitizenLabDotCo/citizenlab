# frozen_string_literal: true

module ReportBuilder
  module Composition
    # Finds the figures in a piece of report text that the run never saw.
    #
    # The model is told to state only numbers it read in a query result, and the
    # numbers readers found wrong were mostly ones it worked out itself: a share of
    # the wrong base, a total added up by hand. This keeps what the run has seen and
    # names what it has not, so the model checks those before the reader does.
    #
    # It names, it does not refuse: a date or a count of sections is a number too,
    # and only the model can tell those from a claim about the data.
    class FigureCheck
      NUMBER = /\d{1,3}(?:[.,   ]\d{3})+(?:[.,]\d+)?|\d+(?:[.,]\d+)?/

      # Counts this small are in every query result, and in every sentence.
      SMALLEST_CHECKED = 13

      def initialize
        @seen = []
      end

      # @param text [String, nil] something the run was shown: a query result, the
      #   project context, the report as it stood.
      def see(text)
        text.to_s.scan(/\d+(?:\.\d+)?/) { |number| @seen << number.to_f }
        @sorted = nil
      end

      # @param texts [Array<String>] plain report text.
      # @return [Array<String>] the figures, as written, that match nothing seen.
      def unseen(texts)
        texts.flat_map { |text| figures_in(text) }.uniq.reject { |figure| seen?(figure) }
      end

      private

      def figures_in(text)
        text.to_enum(:scan, NUMBER).filter_map do
          match = Regexp.last_match
          written = match[0]
          percent = match.post_match.match?(/\A\s?%/)
          next if !percent && readings(written).all? { |value| value < SMALLEST_CHECKED }

          percent ? "#{written}%" : written
        end
      end

      # "1.472" is fourteen hundred in one locale and one and a half in another, so a
      # figure is taken every way it can be read.
      def readings(written)
        digits = written.delete('%')
        grouped = digits.gsub(/[.,   ](?=\d{3}(?:\D|\z))/, '')
        [grouped, digits].uniq.filter_map do |reading|
          Float(reading.tr(',', '.').gsub(/[   ]/, ''), exception: false)
        end
      end

      def seen?(figure)
        readings(figure).any? do |value|
          tolerance = value == value.round ? 0.5 : 0.05
          # A share is seen as 45, as 45.3 or as 0.453.
          near?(value, tolerance) || (figure.end_with?('%') && near?(value / 100.0, tolerance / 100.0))
        end
      end

      def near?(value, tolerance)
        @sorted ||= @seen.sort
        index = @sorted.bsearch_index { |seen| seen >= value - tolerance }
        !index.nil? && @sorted[index] <= value + tolerance
      end
    end
  end
end
