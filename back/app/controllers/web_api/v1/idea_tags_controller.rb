# frozen_string_literal: true

# Managers adding and removing the project's tags on inputs, one or many at a
# time. Survey responses can be tagged too, though their form has no topics question.
class WebApi::V1::IdeaTagsController < ApplicationController
  # All or nothing: when one input or tag can't be found or managed, nothing changes.
  def bulk_update
    ids = Array(params.require(:ids)).uniq
    inputs = Idea.where(id: ids).to_a
    raise ActiveRecord::RecordNotFound if inputs.size < ids.size

    inputs.each { |input| authorize input, :update_tags? }
    IdeaTagsService.new.update!(
      inputs,
      add_topic_ids: Array(params[:add_topic_ids]),
      remove_topic_ids: Array(params[:remove_topic_ids])
    )

    head :no_content
  end
end
