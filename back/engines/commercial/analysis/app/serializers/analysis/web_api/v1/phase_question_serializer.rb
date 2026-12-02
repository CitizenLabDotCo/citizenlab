# frozen_string_literal: true

class Analysis::WebApi::V1::PhaseQuestionSerializer < WebApi::V1::BaseSerializer
  set_type :phase_question

  # The answer cites inputs as `[<input id>]`.
  attributes :question, :answer, :created_at

  attribute :status do |question|
    question.background_task.state
  end

  attribute :inputs_count do |question|
    question.inputs_ids&.size || 0
  end

  # Only questions asked from the input manager are capped. Questions asked in
  # the AI analysis screens read every input that matched their filters.
  attribute :capped do |question|
    question.q_and_a_method == Analysis::CitedQuestionService::Q_AND_A_METHOD &&
      (question.inputs_ids&.size || 0) >= Analysis::CitedQuestionService::MAX_INPUTS
  end
end
