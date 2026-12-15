# frozen_string_literal: true

module ReportBuilder
  module Composition
    # Checks the claims in text a run just wrote. One per run: what counts as seen
    # grows with every query.
    class ClaimChecks
      # @param context_text [String] the project context. Its figures count as seen
      #   and its texts may be quoted.
      def initialize(project, context_text, locale:)
        @quotes = QuoteCheck.new(project)
        @figures = FigureCheck.new
        @wording = WordingCheck.new(locale)
        accept(context_text)
      end

      # @param text [String, nil] something the run was shown.
      def see(text)
        @figures.see(text)
      end

      # Text the report may repeat: the admin's words, the report as it stood.
      def accept(text)
        @figures.see(text)
        @quotes.allow(text)
      end

      # What earlier turns were shown counts as seen.
      def show(history)
        history.each do |message|
          message[:content].each do |block|
            see(block[:text])
            see(block.dig(:tool_result, :content, 0, :text))
          end
        end
      end

      # @return [String, nil] why the patch is refused, if it is.
      def refusal(texts)
        quotes = @quotes.unverified(texts)
        return nil if quotes.empty?

        <<~TEXT.strip
          Nothing was changed. These quotes are not in the project's data word for word:
          #{quotes.map { |quote| "- “#{quote}”" }.join("\n")}
          Copy a quote from a query result exactly as it is stored, in its own language,
          and mark a cut with "…". Words that are yours, a paraphrase or a translation
          go without quotation marks.
        TEXT
      end

      # Not refusals: a date is a figure too, and a URL can hold an underscore.
      # @return [Array<String>] what the model should look at again.
      def notes(texts)
        [unseen_figures(texts), data_names(texts), *loose_wording(texts)].compact
      end

      private

      def unseen_figures(texts)
        figures = @figures.unseen(texts)
        return nil if figures.empty?

        <<~TEXT.strip
          These figures are in what you just wrote, and in no query result or project
          context you have seen: #{figures.join(', ')}.
          For each one that says something about the data, run the query that returns
          it, in SQL rather than by hand, and patch the text if it differs. Leave dates
          and other figures that are not about the data as they are.
        TEXT
      end

      def loose_wording(texts)
        loose = @wording.loose(texts)
        [
          loose[:quantity] && <<~TEXT.strip,
            These sentences state a quantity in words:
            #{bullets(loose[:quantity])}
            Hold each against a count you saw. "Most" and "majority" need more than
            half of the base, and the sentence gives the count and the base ("61 of
            85"). Where the count does not bear the word out, or you have none, patch
            the sentence to say what the count says.
          TEXT
          loose[:cause] && <<~TEXT.strip
            These sentences explain a pattern or say how something came about:
            #{bullets(loose[:cause])}
            Keep an explanation only when the project context or a query result
            states it: an event, a phase or an email on that date, a decision that
            was published. Otherwise patch the sentence to state what happened and
            leave the reason out.
          TEXT
        ]
      end

      def bullets(sentences)
        sentences.map { |sentence| "- #{sentence}" }.join("\n")
      end

      def data_names(texts)
        names = texts.flat_map { |text| text.scan(/\b[a-z]+(?:_[a-z0-9]+)+\b/) }.uniq
        return nil if names.empty?

        "These read as names from the data model: #{names.join(', ')}. A reader never sees " \
          'a table or column name: patch the text to say it in plain words.'
      end
    end
  end
end
