# frozen_string_literal: true

# == Schema Information
#
# Table name: analysis_moved_taggings
#
#  id                   :uuid             not null, primary key
#  ideas_input_topic_id :uuid             not null
#  tag_id               :uuid
#  analysis_id          :uuid
#  custom_field_id      :uuid
#  input_topic_created  :boolean          default(FALSE), not null
#  created_at           :datetime         not null
#  updated_at           :datetime         not null
#
# Indexes
#
#  index_analysis_moved_taggings_on_analysis_id           (analysis_id)
#  index_analysis_moved_taggings_on_custom_field_id       (custom_field_id)
#  index_analysis_moved_taggings_on_ideas_input_topic_id  (ideas_input_topic_id) UNIQUE
#  index_analysis_moved_taggings_on_tag_id                (tag_id)
#
# Foreign Keys
#
#  fk_rails_...  (analysis_id => analysis_analyses.id) ON DELETE => nullify
#  fk_rails_...  (custom_field_id => custom_fields.id) ON DELETE => nullify
#  fk_rails_...  (ideas_input_topic_id => ideas_input_topics.id) ON DELETE => cascade
#  fk_rails_...  (tag_id => analysis_tags.id) ON DELETE => nullify
#
module Analysis
  # Where a tagging that ProjectTagMover added came from: the analysis tag, its
  # analysis and, for the analysis of one survey question, that question. Lets
  # a move be explained and undone (ProjectTagMoveUndoer).
  # `input_topic_created`: the move made the project tag.
  class MovedTagging < ::ApplicationRecord
    belongs_to :ideas_input_topic
    belongs_to :tag, optional: true
    belongs_to :analysis, optional: true
    belongs_to :custom_field, optional: true
  end
end
