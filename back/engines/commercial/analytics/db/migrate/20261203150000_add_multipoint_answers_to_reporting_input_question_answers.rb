# frozen_string_literal: true

class AddMultipointAnswersToReportingInputQuestionAnswers < ActiveRecord::Migration[7.2]
  def change
    replace_view :reporting_input_question_answers, version: 6, revert_to_version: 5
  end
end
