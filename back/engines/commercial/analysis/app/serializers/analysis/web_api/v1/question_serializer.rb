# frozen_string_literal: true

class Analysis::WebApi::V1::QuestionSerializer < WebApi::V1::BaseSerializer
  set_type :analysis_question

  attributes :filters, :custom_field_ids, :question, :answer, :accuracy, :created_at, :updated_at, :missing_inputs_count, :generated_at
  attribute :inputs_count do |question|
    question.inputs_ids&.size || 0
  end

  belongs_to :background_task, class_name: 'Analysis::BackgroundTask'
  # The files a manager sends with a question in the input manager belong to no
  # project, and stay private to them.
  has_many :files, serializer: WebApi::V1::FileV2Serializer do |question|
    question.attached_files.where.associated(:files_projects)
  end
end
