# frozen_string_literal: true

class AddSurveyPopupMomentsToPhases < ActiveRecord::Migration[7.2]
  def change
    add_column :phases, :survey_popup_homepage_enabled, :boolean, default: true, null: false
    add_column :phases, :survey_popup_custom_page_enabled, :boolean, default: true, null: false
    add_column :phases, :survey_popup_after_event_enabled, :boolean, default: true, null: false
    add_column :phases, :survey_popup_after_vote_enabled, :boolean, default: true, null: false
  end
end
