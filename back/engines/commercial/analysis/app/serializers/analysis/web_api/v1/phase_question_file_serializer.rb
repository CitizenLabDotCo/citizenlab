# frozen_string_literal: true

# A file sent with a question in the input manager. Without its URL: the file
# is only read by the LLM.
class Analysis::WebApi::V1::PhaseQuestionFileSerializer < WebApi::V1::BaseSerializer
  set_type :phase_question_file

  attributes :name, :size, :mime_type
end
