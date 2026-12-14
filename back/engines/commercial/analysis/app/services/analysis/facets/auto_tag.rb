# frozen_string_literal: true

module Analysis
  module Facets
    # Per analysis tag (auto tag), the number of the ideas that have it.
    class AutoTag
      def key = 'auto_tag_id'

      def counts(ideas)
        Tagging.where(input_id: ideas.select(:id)).group(:tag_id).count
      end
    end
  end
end
