# frozen_string_literal: true

module Analysis
  module Facets
    # Per option of a registration field, such as gender, the number of the
    # ideas whose author chose it. '_blank' counts the ideas whose author gave
    # no answer. Ideas without an author (anonymous) are not counted.
    class AuthorCustomFieldAnswer
      def initialize(field)
        @field = field
      end

      def key = 'author_custom_field_answers'

      def counts(ideas)
        # One row per idea, so the counter counts ideas, not their authors.
        author_per_idea = ::User.joins(:ideas).where(ideas: { id: ideas.select(:id) })

        { @field.id => UserCustomFields::FieldValueCounter.counts_by_field_option(author_per_idea, @field) }
      end
    end
  end
end
