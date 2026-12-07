# frozen_string_literal: true

class WebApi::V1::AIAssistant::ToolCallsController < ApplicationController
  before_action { require_feature!('ai_assistant') }
  before_action :set_tool_call

  def approve
    render_decision(decider.approve!)
  end

  def reject
    render_decision(decider.reject!(params.dig(:ai_assistant_tool_call, :reason)))
  end

  def answer
    render_decision(decider.answer!(answer_params))
  end

  private

  def answer_params
    params.require(:ai_assistant_tool_call).permit(answers: [:question, :answer, { answer: [] }])[:answers].to_a.map(&:to_h)
  end

  def set_tool_call
    @tool_call = authorize(::AIAssistant::ToolCall.find(params[:id]))
  end

  def decider
    ::AIAssistant::ToolCallDecider.new(@tool_call, current_user)
  end

  def render_decision(outcome)
    case outcome
    when :ok
      render json: WebApi::V1::AIAssistant::ToolCallSerializer.new(@tool_call.reload, params: jsonapi_serializer_params).serializable_hash
    when :expired
      render json: { errors: { base: [{ error: 'tool_call_expired' }] } }, status: :unprocessable_entity
    when :not_awaiting_user
      render json: { errors: { base: [{ error: 'tool_call_not_awaiting_user' }] } }, status: :conflict
    when :needs_approval
      render json: { errors: { base: [{ error: 'tool_call_needs_approval' }] } }, status: :unprocessable_entity
    when :needs_answers
      render json: { errors: { base: [{ error: 'tool_call_needs_answers' }] } }, status: :unprocessable_entity
    when :invalid_answers
      render json: { errors: { answers: [{ error: 'invalid' }] } }, status: :unprocessable_entity
    when :too_long
      render json: { errors: { answers: [{ error: 'too_long' }] } }, status: :unprocessable_entity
    else
      render json: { errors: { base: [{ error: 'conversation_busy' }] } }, status: :conflict
    end
  end
end
