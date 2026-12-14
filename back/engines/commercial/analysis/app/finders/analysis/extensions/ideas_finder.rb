# frozen_string_literal: true

module Analysis
  module Extensions
    module IdeasFinder
      private

      # The inputs with one of these analysis tags (auto tags). Taggings are
      # staff data, so only a moderator's inputs are filtered on them.
      def auto_tags_condition(tag_ids)
        return if tag_ids.blank?

        moderatable_records.where(id: Tagging.where(tag_id: tag_ids).select(:input_id))
      end
    end
  end
end
