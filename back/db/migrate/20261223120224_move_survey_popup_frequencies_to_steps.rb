# frozen_string_literal: true

# The popup frequency is now one of five steps (10, 25, 50, 75, 100). A frequency of 0 was the only
# way to switch the popup off, so it becomes "every moment switched off". Any other value moves to
# the nearest step.
class MoveSurveyPopupFrequenciesToSteps < ActiveRecord::Migration[7.2]
  def up
    safety_assured do
      execute <<~SQL.squish
        UPDATE phases
        SET survey_popup_homepage_enabled = false,
            survey_popup_custom_page_enabled = false,
            survey_popup_after_event_enabled = false,
            survey_popup_after_vote_enabled = false,
            survey_popup_frequency = NULL
        WHERE survey_popup_frequency = 0
      SQL

      execute <<~SQL.squish
        UPDATE phases
        SET survey_popup_frequency = CASE
          WHEN survey_popup_frequency < 18 THEN 10
          WHEN survey_popup_frequency < 38 THEN 25
          WHEN survey_popup_frequency < 63 THEN 50
          WHEN survey_popup_frequency < 88 THEN 75
          ELSE 100
        END
        WHERE survey_popup_frequency NOT IN (10, 25, 50, 75, 100)
      SQL
    end
  end

  def down
    # The earlier frequencies cannot be brought back.
  end
end
