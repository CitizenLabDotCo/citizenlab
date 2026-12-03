# frozen_string_literal: true

class Analysis::WebApi::V1::PhaseChatSerializer < WebApi::V1::BaseSerializer
  set_type :phase_chat

  attributes :updated_at

  # A chat is named after its first question.
  attribute :title do |chat|
    chat.questions.min_by(&:created_at)&.question
  end
end
