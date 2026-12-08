# This migration comes from analysis (originally 20261208130000)
# frozen_string_literal: true

# Per input a cited answer quotes, the words it quotes, so the input manager
# can mark them when the input is opened from the answer.
class AddQuotesToAnalysisQuestions < ActiveRecord::Migration[7.2]
  def change
    add_column :analysis_questions, :quotes, :jsonb, null: false, default: {}
  end
end
