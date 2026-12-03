# frozen_string_literal: true

class WebApi::V1::InputReviewItemSerializer < WebApi::V1::BaseSerializer
  set_type :input_review_item

  attributes :channel, :kind, :raw_text, :from_label, :received_at, :status,
    :reject_reason, :reject_note, :ai_status, :ai_result, :decisions, :input_ids, :reviewed_at, :created_at

  attribute :matches_answers, &:matches_answers?
end
