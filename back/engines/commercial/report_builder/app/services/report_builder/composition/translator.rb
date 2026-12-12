# frozen_string_literal: true

module ReportBuilder
  module Composition
    # Fills in the platform's other locales for text a run wrote in one.
    #
    # The composition itself stays single-locale on purpose: a report argued once
    # reads better than the same report argued five times over, and every extra
    # language in the run is another thing for it to get wrong halfway through.
    # Translating what it wrote afterwards keeps the reasoning in one language and
    # still gives every reader their own.
    #
    # A failed translation is not worth losing a composition over, so it leaves the
    # text in the locale it was written in and reports itself.
    class Translator
      MODEL_ID = ENV.fetch('BEDROCK_SONNET_MODEL', 'eu.anthropic.claude-sonnet-4-5-20250929-v1:0')

      # What the calls below cost, in the shape a run records. A translation is paid
      # model work like any other round, so the run that asked for it owns the bill.
      attr_reader :usage

      # @param locale [String] the locale the run wrote in.
      # @param locales [Array<String>, nil] every locale to end up with. The
      #   platform's own by default.
      # @param chat [#ask, nil] the model to translate with.
      # @param recorder [Recorder, nil] writes each exchange to the run's transcript.
      #   Without one a translation that came back wrong leaves nothing to read.
      def initialize(locale:, locales: nil, chat: nil, recorder: nil)
        @locale = locale
        @locales = locales
        @chat = chat
        @recorder = recorder
        @usage = Hash.new(0)
      end

      # @param texts [Hash{String=>String}] id => the text as the run wrote it. The
      #   ids are opaque: the model only has to hand them back.
      # @return [Hash{String=>Hash{String=>String}}] id => multiloc, always carrying
      #   the locale the run wrote in, whatever else came back.
      def call(texts)
        written = texts.select { |_, text| text.is_a?(String) && text.present? }
        multilocs = written.transform_values { |text| { @locale => text } }
        return multilocs if multilocs.empty? || targets.empty?

        by_target = targets.index_with { |target| translated(written, target) }.compact
        report_missing(targets - by_target.keys)

        multilocs.to_h do |id, multiloc|
          filled = by_target.transform_values { |texts_in_locale| texts_in_locale[id] }
          # The reply is free text parsed as JSON, so a value can be any JSON type. A
          # text that is only a number comes back as one, and anything but a string
          # raises when the layout holding it is saved — long after this run is paid for.
          [id, multiloc.merge(filled.select { |_, text| text.is_a?(String) && text.present? })]
        end
      end

      private

      def targets
        @targets ||= locales.map(&:to_s) - [@locale]
      end

      def locales
        @locales.presence ||
          AppConfiguration.instance.settings('core', 'locales').presence ||
          [@locale]
      end

      # A locale that did not come back leaves its readers with a language they did
      # not ask for, and nothing about the page says so. Loud here, because the only
      # other way to notice is to read the report in that language.
      def report_missing(missing)
        return if missing.empty?

        ErrorReporter.report_msg(
          "Report translation came back without #{missing.join(', ')}",
          extra: { locale: @locale, targets: targets }
        )
      end

      # A model asked for nl-BE sometimes answers under nl, and a locale that does not
      # match exactly is a reader silently left with a language they did not ask for.
      # Only a target can be matched, so an invented locale still goes nowhere.
      def texts_for(translations, target)
        found = translations[target] ||
                translations.find { |locale, _| language(locale) == language(target) }&.last

        found if found.is_a?(Hash)
      end

      def language(locale)
        locale.to_s.downcase.split(/[-_]/).first
      end

      # One language per call. The model is given no output limit, and a reply it cut
      # off is unparseable, so asking for every language at once would lose the whole
      # report's translation to one long answer. This way a cut-off costs one language.
      def translated(texts, target)
        parsed = translate(texts, target)
        # One language was asked for, so a flat object of ids is the answer. A model
        # that wrapped it in the locale anyway is still read.
        found = parsed.values.any?(Hash) ? texts_for(parsed, target) : parsed
        found.presence
      end

      def translate(texts, target)
        asked = prompt(texts, target)
        # Kept, not replayed: the next turn continues the conversation about the
        # report, and this one carries the whole report as prose.
        @recorder&.record({ role: 'user', content: [{ text: asked }] }, replayed: false)

        answer = chat.ask(asked)
        reply = answer.content.to_s
        @recorder&.record(
          { role: 'assistant', content: [{ text: reply }] }, usage: answer, replayed: false
        )
        count_usage(answer)

        # The model is asked for one JSON object; taking the outermost braces makes a
        # code fence or a line of preamble harmless.
        parsed = JSON.parse(reply[/\{.*\}/m].to_s)
        parsed.is_a?(Hash) ? parsed : {}
      rescue StandardError => e
        ErrorReporter.report(e, extra: { locale: @locale, target: target, ids: texts.keys })
        {}
      end

      # The provider names these differently per SDK; a count it does not report is
      # left out rather than guessed at.
      def count_usage(answer)
        %i[input_tokens output_tokens cache_read_input_tokens cache_write_input_tokens].each do |field|
          @usage[field.to_s] += answer.public_send(field).to_i if answer.respond_to?(field)
        end
      end

      def prompt(texts, target)
        <<~PROMPT
          Translate the texts below out of #{@locale} and into #{target}.

          They are the text of a report a local government publishes to its residents.
          Translate for a reader of that language rather than word by word, and keep the
          register: plain, factual, no marketing.

          - Leave HTML tags and their attributes exactly as they are, and translate only
            the text between them.
          - Leave anything inside {curly braces} exactly as it is: it is a placeholder.
          - Keep the punctuation each text ends with.
          - Do not add or drop sentences, and leave proper names alone.
          - Text between quotation marks that quotes what a participant wrote stays
            word for word in the language it is in. Put your translation after it, in
            brackets and without quotation marks: (translation: ...). Where a quote
            already has such a translation after it, translate only that.

          The texts are a JSON object of id to text:

          #{JSON.pretty_generate(texts)}

          Answer with one JSON object and nothing else: exactly the same ids as keys,
          and the translated text as values.
        PROMPT
      end

      def chat
        @chat ||= RubyLLM.chat(model: MODEL_ID, provider: :bedrock, assume_model_exists: true)
      end
    end
  end
end
