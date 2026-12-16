# frozen_string_literal: true

# Messages from other channels that wait for a manager before they count as
# inputs (see InputReviewItem). Open wherever AI analysis is on, since AI
# reads every message.
class WebApi::V1::InputReviewItemsController < ApplicationController
  before_action { require_feature!('analysis') }
  before_action :set_item, only: %i[show rerun decide reject]

  # Pending items first, the most recently received first.
  def index
    phase = Phase.find(params[:phase_id])
    authorize InputReviewItem.new(phase:), :index?
    items = policy_scope(InputReviewItem).where(phase:)

    render json: {
      **WebApi::V1::InputReviewItemSerializer.new(items.pending_first, params: jsonapi_serializer_params).serializable_hash,
      meta: { counts: InputReviewItem::STATUSES.index_with(0).merge(items.group(:status).count) }
    }
  end

  def show
    render json: serialize(@item)
  end

  def create
    item = InputReviewItem.new(
      phase: Phase.find(params[:phase_id]),
      received_at: Time.current,
      **params.require(:input_review_item).permit(:channel, :kind, :raw_text, :from_label, :received_at).to_h.compact_blank.symbolize_keys
    )
    authorize item
    raise ApiError.from_record(item) if !item.save

    InputReviewAIJob.perform_later(item)
    render json: serialize(item), status: :created
  end

  # Reads the message with AI again, for example after it failed.
  def rerun
    raise ApiError.new(:not_pending, value: @item.status) if !@item.pending?

    @item.update!(ai_status: 'pending', ai_result: {})
    InputReviewAIJob.perform_later(@item)
    render json: serialize(@item)
  end

  # Adds or discards some of the proposals AI made from the message.
  def decide
    InputReviewDecisionService.new(@item, current_user).decide!(decision_params)
    render json: serialize(@item.reload)
  end

  def reject
    InputReviewDecisionService.new(@item, current_user).reject!(reason: params[:reject_reason], note: params[:reject_note])
    render json: serialize(@item.reload)
  end

  private

  def decision_params
    Array.wrap(params[:decisions]).map do |decision|
      next {} if !decision.is_a?(ActionController::Parameters)

      {
        **decision.permit(:index, :decision, :title, :text).to_h.symbolize_keys,
        answers: decision[:answers].presence&.to_unsafe_h
      }.compact
    end
  end

  def set_item
    @item = InputReviewItem.find(params[:id])
    authorize @item
  end

  def serialize(item)
    WebApi::V1::InputReviewItemSerializer.new(item, params: jsonapi_serializer_params).serializable_hash
  end
end
