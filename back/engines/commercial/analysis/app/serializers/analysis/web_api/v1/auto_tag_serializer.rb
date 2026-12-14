# frozen_string_literal: true

# A tag of a phase's main analysis, as the input manager shows it (see
# Analysis::PhaseAutoTags). `total_count` is the number of inputs of the
# analysis with the tag.
class Analysis::WebApi::V1::AutoTagSerializer < WebApi::V1::BaseSerializer
  set_type :auto_tag

  attributes :name, :tag_type

  attribute :total_count do |tag, params|
    params[:counts][tag.id] || 0
  end
end
