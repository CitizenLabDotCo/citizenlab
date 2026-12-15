# frozen_string_literal: true

module Analysis
  module Extensions
    module IdeasFinder
      # The AI analysis's author filters: author_custom_<field id>[] for answers
      # and author_custom_<field id>_from / _to for bounds.
      AUTHOR_CUSTOM_PARAM = /\Aauthor_custom_(\h{8}-\h{4}-\h{4}-\h{4}-\h{12})(?:_(from|to))?\z/
      AUTHOR_ANSWER_INPUT_TYPES = %w[select multiselect number].freeze
      AUTHOR_RANGE_INPUT_TYPES = %w[number].freeze

      # The inputs whose author is unknown: anonymous ones and those without an
      # author (deleted account, typed in, imported). They count as "No answer"
      # and never match an answer, so an anonymous author's answers can't be
      # inferred. `anonymous` is checked as well as the author, in case an
      # anonymous input still has its author id.
      def self.without_known_author(ideas)
        ideas.where(author_id: nil).or(ideas.where(anonymous: true))
      end

      private

      # The inputs with one of these analysis tags (auto tags). Taggings are
      # staff data, so only a moderator's inputs are filtered on them.
      def auto_tags_condition(tag_ids)
        return if tag_ids.blank?

        moderatable_records.where(id: Tagging.where(tag_id: tag_ids).select(:input_id))
      end

      # The author filters' param names hold a field id, so they can't have a
      # *_condition method each like the other filters.
      def _filter_records
        super

        filters = author_custom_filters
        @records = author_custom_condition(filters) if filters.any?
      end

      # Demographics are personal data, so only a moderator's inputs are
      # filtered on them, as only moderators can use the AI analysis.
      def author_custom_condition(filters)
        filters.reduce(moderatable_records) do |ideas, (field, predicate, value)|
          answered = ideas.where(anonymous: false, author: authors_answering(field, predicate, value))
          no_answer = !predicate && value.include?(nil)

          no_answer ? answered.or(::Analysis::Extensions::IdeasFinder.without_known_author(ideas)) : answered
        end
      end

      # Matched with the AI analysis's matching code (AnswerableFilter), as
      # Analysis::InputsFinder does, but not identically: nil ("No answer") is
      # combined with the other values as "or" (and author_custom_condition
      # adds the inputs whose author is unknown); a domicile option is read
      # through CustomFieldOption#answer_key, which also finds the "Somewhere
      # else" answers; exact number values are only read for the year of birth;
      # and values this finder can't apply set no filter instead of raising
      # (see author_custom_filters).
      def authors_answering(field, predicate, value)
        authors = ::AnswerableFilter.new(field, ::User.all)
        return predicate == 'from' ? authors.gteq(value) : authors.lteq(value) if predicate

        answers = value.compact
        return authors.absent if answers.empty?

        answering = authors.one_of(answer_keys(field, answers))
        value.include?(nil) ? answering.or(authors.absent) : answering
      end

      # The stored answers: a number as is, a choice by its option's answer key.
      def answer_keys(field, answers)
        return answers.map(&:to_i) if field.input_type == 'number'

        field.options.where(key: answers).includes(:area).map(&:answer_key)
      end

      # [field, predicate, value] for each author filter param that can be
      # applied. Anything else sets no filter, as with the other filters.
      def author_custom_filters
        parsed = params.to_h.filter_map do |key, value|
          match = AUTHOR_CUSTOM_PARAM.match(key.to_s)
          next if !match

          field_id, predicate = match.captures
          field_id = field_id.downcase # Ids are stored in lower case.
          value = predicate ? count_bound(value) : author_answer_values(value)
          [field_id, predicate, value] if !value.nil?
        end
        return [] if parsed.empty?

        fields = ::CustomField.registration.where(id: parsed.map(&:first)).index_by(&:id)
        parsed.filter_map do |field_id, predicate, value|
          field = fields[field_id]
          [field, predicate, value] if field && author_filter_supported?(field, predicate, value)
        end
      end

      # Option keys, with an empty value for "No answer" (?author_custom_<id>[]=).
      def author_answer_values(value)
        return if !value.is_a?(Array) || value.empty?
        return if !value.all? { |answer| answer.nil? || answer.is_a?(String) }

        value.map(&:presence)
      end

      def author_filter_supported?(field, predicate, value)
        return AUTHOR_RANGE_INPUT_TYPES.include?(field.input_type) if predicate
        return false if AUTHOR_ANSWER_INPUT_TYPES.exclude?(field.input_type)

        return true if field.input_type != 'number'

        # Exact number answers are compared as integers, which fails on any
        # stored decimal answer. Only the year of birth is integer-only, so
        # other number fields only take "No answer" and the _from / _to bounds.
        answers = value.compact
        return true if answers.empty?

        field.code == 'birthyear' && answers.all? { |answer| answer.match?(/\A-?\d+\z/) }
      end
    end
  end
end
