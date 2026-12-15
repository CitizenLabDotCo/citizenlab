# frozen_string_literal: true

module Analysis
  module Facets
    # Per option of a registration field, such as gender, the number of the
    # ideas whose author chose it. '_blank' counts the ideas whose author gave
    # no answer or is unknown (anonymous or no author), as the "No answer"
    # filter lists them.
    class AuthorCustomFieldAnswer
      def initialize(field)
        @field = field
      end

      def key = 'author_custom_field_answers'

      def counts(ideas)
        ideas = ::Idea.where(id: ideas.select(:id))

        # One row per idea, so the counter counts ideas, not their authors.
        author_per_idea = ::User.joins(:ideas).where(ideas: { id: ideas.select(:id), anonymous: false })
        counts = UserCustomFields::FieldValueCounter.counts_by_field_option(author_per_idea, @field)
        counts[UserCustomFields::FieldValueCounter::UNKNOWN_VALUE_LABEL] +=
          ::Analysis::Extensions::IdeasFinder.without_known_author(ideas).count

        { @field.id => counts }
      end
    end
  end
end
