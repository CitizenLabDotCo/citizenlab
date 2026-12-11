# This migration comes from analysis (originally 20261208100000)
# frozen_string_literal: true

# The list filters a question from the input manager read its inputs with, so
# its answer can say how many inputs came in since and be made again with them.
class AddListedFiltersToAnalysisQuestions < ActiveRecord::Migration[7.2]
  def change
    add_column :analysis_questions, :listed_filters, :jsonb
  end
end
