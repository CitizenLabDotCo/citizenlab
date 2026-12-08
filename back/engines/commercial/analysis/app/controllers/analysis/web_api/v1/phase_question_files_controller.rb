# frozen_string_literal: true

module Analysis
  module WebApi
    module V1
      # Files a manager uploads to send with their next question in the input
      # manager (see PhaseQuestionsController#create). They belong to no
      # project, so they stay out of the project's files: only the manager
      # who uploaded them reads them, through the answer. No URL to a file is
      # given out.
      class PhaseQuestionFilesController < ApplicationController
        include CarrierwaveErrorDetailsTransformation

        before_action :set_phase

        def create
          file = Files::File.new(uploader: current_user, category: :ai_question)
          file.content_by_content = params.require(:file).permit(:content, :name).tap do |file_params|
            file_params.require(%i[content name])
          end
          check = QuestionFileCheck.new(file)

          if (error = check.error)
            return render json: { errors: { file: [{ error: }] } }, status: :unprocessable_entity
          end

          # The type read from the bytes decides how the LLM reads the file.
          file.content.file.content_type = check.content_type
          if file.save
            render json: serialize(file), status: :created
          else
            render json: { errors: transform_carrierwave_error_details(file.errors, :content) }, status: :unprocessable_entity
          end
        end

        # Removes a file the manager uploaded and has not sent yet.
        def destroy
          Files::File.ai_question.where(uploader: current_user).where.missing(:files_projects, :attachments)
            .find(params[:id]).destroy!

          head :no_content
        end

        private

        def set_phase
          @phase = Phase.find(params[:phase_id])
          authorize @phase, :create?, policy_class: PhaseQuestionPolicy
        end

        def serialize(file)
          PhaseQuestionFileSerializer.new(file, params: jsonapi_serializer_params).serializable_hash
        end
      end
    end
  end
end
