# frozen_string_literal: true

# Poll and external survey phases now respect submission_enabled = false. Before, they ignored it,
# so phases that kept false from an earlier method still took responses. Keep them doing so.
class EnableSubmissionForPollAndSurveyPhases < ActiveRecord::Migration[7.2]
  def up
    safety_assured do
      execute <<~SQL.squish
        UPDATE phases
        SET submission_enabled = true
        WHERE participation_method IN ('poll', 'survey')
          AND submission_enabled IS NOT TRUE
      SQL
    end
  end

  def down
    raise ActiveRecord::IrreversibleMigration
  end
end
