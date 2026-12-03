# frozen_string_literal: true

# Managers correcting the answers of a submitted survey response, and the
# history of those corrections. Respondents edit through IdeasController#update.
class WebApi::V1::IdeaAnswersController < ApplicationController
  before_action :set_idea

  def update
    authorize @idea, :update_answers?

    # The service accepts only the keys of editable questions and checks each
    # value against its question's schema.
    answers = params.require(:answers).to_unsafe_h
    IdeaAnswerEditService.new(@idea, current_user).update!(answers, reason: params[:reason])

    render json: WebApi::V1::IdeaSerializer.new(
      @idea.reload,
      params: jsonapi_serializer_params,
      include: %i[author]
    ).serializable_hash, status: :ok
  end

  def edits
    authorize @idea, :answer_edits?

    render json: WebApi::V1::AnswerEditSerializer.new(
      IdeaAnswerEditService.history(@idea),
      params: jsonapi_serializer_params
    ).serializable_hash, status: :ok
  end

  private

  def set_idea
    @idea = Idea.find(params[:idea_id])
  end
end
