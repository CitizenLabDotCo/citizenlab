# frozen_string_literal: true

module ReportBuilder
  module Composition
    # Finds the quotes in report text that are not in the project's data.
    #
    # Compares words, not characters: case, punctuation, markup and the kind of
    # apostrophe may differ without the quote being less exact.
    class QuoteCheck
      # Shorter passages in quotation marks are names and phrases.
      MIN_WORDS = 5

      # A shorter part between two cuts proves nothing.
      MIN_FRAGMENT_WORDS = 3

      QUOTED = /“([^”]+)”|„([^“”]+)[“”]|«([^»]+)»|"([^"]+)"/
      CUT = /…|\.\.\.|\[[^\]]{0,3}\]/

      def initialize(project)
        @project = project
        @allowed = []
      end

      # Text that may be quoted although no participant wrote it.
      def allow(text)
        @allowed << normalize(text)
      end

      # @return [Array<String>] the quotes that are not in the data word for word.
      def unverified(texts)
        texts.flat_map { |text| quotes_in(text) }.uniq.reject { |quote| found?(quote) }
      end

      private

      def quotes_in(text)
        text.scan(QUOTED).map { |groups| groups.compact.first.strip }
          .select { |quote| normalize(quote).split.size >= MIN_WORDS }
      end

      def found?(quote)
        fragments = quote.split(CUT).map { |part| normalize(part) }
          .select { |part| part.split.size >= MIN_FRAGMENT_WORDS }

        fragments.all? { |part| haystacks.any? { |text| text.include?(part) } }
      end

      def haystacks
        [corpus, *@allowed]
      end

      def normalize(text)
        ReportText.plain(text).unicode_normalize(:nfkc).downcase.gsub(/[^[:alnum:]]+/, ' ').strip
      end

      # Read once: a run patches the report many times.
      def corpus
        @corpus ||= normalize(sources.join(' | '))
      end

      def sources
        inputs = @project.ideas.published
        comments = Comment.where(idea_id: inputs.select(:id))
        feedback = OfficialFeedback.where(idea_id: inputs.select(:id))
        phases = @project.phases

        [
          inputs.pluck(:title_multiloc, :body_multiloc),
          CustomFieldAnswer.where(answerable_type: 'Idea', answerable_id: inputs.select(:id)).pluck(:value),
          comments.pluck(:body_multiloc),
          feedback.pluck(:body_multiloc),
          phases.pluck(:title_multiloc, :description_multiloc),
          @project.events.pluck(:title_multiloc, :description_multiloc),
          @project.title_multiloc, @project.description_preview_multiloc,
          form_texts(phases)
        ].flat_map { |value| ReportText.strings(value) }
      end

      def form_texts(phases)
        forms = CustomForm.where(participation_context: [@project, *phases])
        fields = CustomField.where(resource_id: forms.select(:id))

        [
          fields.pluck(:title_multiloc, :description_multiloc),
          CustomFieldOption.where(custom_field_id: fields.select(:id)).pluck(:title_multiloc)
        ]
      end
    end
  end
end
