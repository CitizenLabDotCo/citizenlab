# frozen_string_literal: true

# This migration comes from analytics (originally 20261208150000)
# Nothing has filled or read these tables since the Matomo import was removed.
# A rollback recreates them empty; the data is not restored.
class DropMatomoVisitTables < ActiveRecord::Migration[7.2]
  def change
    drop_table :analytics_dimension_projects_fact_visits, id: false do |t|
      t.belongs_to :dimension_project, type: :uuid, index: { name: 'i_p_v_project' } # No FK as projects is a view
      t.belongs_to :fact_visit, type: :uuid, foreign_key: { to_table: 'analytics_fact_visits' }, index: { name: 'i_p_v_visit' }
      t.index %i[dimension_project_id fact_visit_id], unique: true, name: 'i_analytics_dim_projects_fact_visits_on_project_and_visit_ids'
    end

    drop_table :analytics_dimension_locales_fact_visits, id: false do |t|
      t.belongs_to :dimension_locale, type: :uuid, foreign_key: { to_table: 'analytics_dimension_locales' }, index: { name: 'i_l_v_locale' }
      t.belongs_to :fact_visit, type: :uuid, foreign_key: { to_table: 'analytics_fact_visits' }, index: { name: 'i_l_v_visit' }
      t.index %i[dimension_locale_id fact_visit_id], unique: true, name: 'i_analytics_dim_locales_fact_visits_on_locale_and_visit_ids'
    end

    drop_table :analytics_fact_visits, id: :uuid do |t|
      t.string :visitor_id, null: false
      t.belongs_to :dimension_user, null: true, type: :uuid, index: { name: 'i_v_user' } # No FK as users is a view
      t.belongs_to :dimension_referrer_type, null: false, type: :uuid, foreign_key: { to_table: 'analytics_dimension_referrer_types' }, index: { name: 'i_v_referrer_type' }
      t.belongs_to :dimension_date_first_action, null: false, type: :date, foreign_key: { to_table: 'analytics_dimension_dates', primary_key: 'date' }, index: { name: 'i_v_first_action' }
      t.belongs_to :dimension_date_last_action, null: false, type: :date, foreign_key: { to_table: 'analytics_dimension_dates', primary_key: 'date' }, index: { name: 'i_v_last_action' }
      t.integer :duration, null: false
      t.integer :pages_visited, null: false
      t.boolean :returning_visitor, null: false, default: false
      t.string :referrer_name
      t.string :referrer_url
      t.integer :matomo_visit_id, null: false, index: { unique: true, name: 'i_v_matomo_visit' }
      t.timestamp :matomo_last_action_time, null: false, index: { name: 'i_v_timestamp' }
    end

    drop_table :analytics_dimension_locales, id: :uuid do |t|
      t.string :name, null: false, index: { unique: true }
    end

    drop_table :analytics_dimension_referrer_types, id: :uuid do |t|
      t.string :key, null: false, index: { unique: true, name: 'i_d_referrer_key' }
      t.string :name, null: false
    end
  end
end
