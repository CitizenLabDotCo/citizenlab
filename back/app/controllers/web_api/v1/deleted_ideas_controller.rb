# frozen_string_literal: true

# The bin of survey responses deleted from the manager: restore them, or delete
# them for good before their time there is up. The bulk actions are all or
# nothing: when one input can't be found or changed, none are.
class WebApi::V1::DeletedIdeasController < ApplicationController
  def restore
    input = Idea.deleted.find(params[:id])
    authorize input, :restore?

    input.restore!
    sidefx.after_restore(input, current_user)
    head :ok
  end

  def bulk_restore
    inputs = find_all_by_ids
    inputs.each { |input| authorize input, :restore? }

    ActiveRecord::Base.transaction { inputs.each(&:restore!) }
    inputs.each { |input| sidefx.after_restore(input, current_user) }
    head :ok
  end

  def destroy
    input = Idea.deleted.find(params[:id])
    authorize input, :destroy_permanently?

    input.destroy!
    sidefx.after_destroy(input, current_user)
    head :ok
  end

  def bulk_destroy
    inputs = find_all_by_ids
    inputs.each { |input| authorize input, :destroy_permanently? }

    destroyed = ActiveRecord::Base.transaction { inputs.map(&:destroy!) }
    destroyed.each { |input| sidefx.after_destroy(input, current_user) }
    head :ok
  end

  private

  def find_all_by_ids
    ids = Array(params.require(:ids)).uniq
    inputs = Idea.deleted.where(id: ids).to_a
    raise ActiveRecord::RecordNotFound if inputs.size < ids.size

    inputs
  end

  def sidefx
    @sidefx ||= SideFxIdeaService.new
  end
end
