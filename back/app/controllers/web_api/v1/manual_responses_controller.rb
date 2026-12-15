# frozen_string_literal: true

# Managers adding a survey response they received offline: on paper, by
# phone, by email and so on.
class WebApi::V1::ManualResponsesController < ApplicationController
  def create
    phase = Phase.find(params[:phase_id])
    service = ManualSurveyResponseService.new(phase)

    survey_response = service.build(channel: params[:channel], typed_in_by: current_user)
    authorize survey_response, :create_manual_response?
    raise ApiError.new(:disabled_on_phase, field: :channel, value: survey_response.channel) unless phase.channel_enabled?(survey_response.channel)

    service.save!(survey_response, answers_param)

    render json: WebApi::V1::IdeaSerializer.new(
      survey_response.reload,
      params: jsonapi_serializer_params,
      include: %i[author typed_in_by]
    ).serializable_hash, status: :created
  end

  private

  # The service accepts only the keys of questions a manager can answer and
  # checks each value against its question's schema.
  def answers_param
    params.fetch(:answers, {}).to_unsafe_h
  end
end
