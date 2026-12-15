# frozen_string_literal: true

module ReportBuilder
  module Composition
    # Finds the figures in report text that the run never saw in a query result or
    # the project context. Wrong figures were mostly ones the model worked out itself.
    class FigureCheck
      NUMBER = /\d{1,3}(?:[.,   ]\d{3})+(?:[.,]\d+)?|\d+(?:[.,]\d+)?/

      # Smaller counts are in every query result.
      SMALLEST_CHECKED = 13

      def initialize
        @seen = []
      end

      # @param text [String, nil] something the run was shown.
      def see(text)
        text.to_s.scan(/\d+(?:\.\d+)?/) { |number| @seen << number.to_f }
        @sorted = nil
      end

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

      # "1.472" is a thousand in one locale and a decimal in another.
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
