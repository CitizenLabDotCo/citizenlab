# frozen_string_literal: true

class Analysis::WebApi::V1::PhaseQuestionSerializer < WebApi::V1::BaseSerializer
  set_type :phase_question

  # The answer cites inputs as `[<input id>]`. It was made at `generated_at`,
  # later than `created_at` when it was made again.
  attributes :question, :answer, :created_at, :generated_at, :feedback

  # Set on cited answers: what the LLM looked for, how many of the inputs it
  # read were relevant, and questions to ask next.
  attributes :looked_for, :matched_count, :follow_ups

  # Per cited input id, the words of the input the answer quotes.
  attributes :quotes

  belongs_to :chat, record_type: :phase_chat, serializer: ::Analysis::WebApi::V1::PhaseChatSerializer

  attribute :status do |question|
    question.background_task.state
  end

  attribute :inputs_count do |question|
    question.inputs_ids&.size || 0
  end

  # Inputs that came in since the question was asked, which its filters list
  # and its answer did not read. Null when unknown, as for questions asked
  # before the filters were kept.
  attribute :new_inputs_count do |question, params|
    params[:new_inputs_counts]&.[](question.id)
  end

  # The inputs the answer cites that were deleted since.
  attribute :deleted_input_ids do |question, params|
    params[:deleted_input_ids]&.[](question.id) || []
  end

  # The files sent with the question, without their URLs: the manager reads
  # them through the answer only.
  attribute :files do |question|
    question.attached_files.map { |file| file.slice(:id, :name, :size) }
  end

  # Only questions asked from the input manager are capped. Questions asked in
  # the AI analysis screens read every input that matched their filters.
  attribute :capped do |question|
    question.q_and_a_method == Analysis::CitedQuestionService::Q_AND_A_METHOD &&
      (question.inputs_ids&.size || 0) >= Analysis::CitedQuestionService::MAX_INPUTS
  end
end
