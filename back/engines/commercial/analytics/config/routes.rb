# frozen_string_literal: true

Analytics::Engine.routes.draw do
  namespace :web_api, defaults: { format: :json } do
    namespace :v1 do
      resources :analytics, only: %i[index create]
      get 'analytics/schema/:fact', to: 'analytics#schema'
    end
  end

  namespace :web_api do
    namespace :v1 do
      get 'graph_data_units/live', to: 'graph_data_units#live'
      get 'graph_data_units/public', to: 'graph_data_units#public'
      # The path before graph data units moved here, for front ends deployed before the
      # move. Remove one release after it ships.
      get 'reports/graph_data_units/live', to: 'graph_data_units#live'
    end
  end
end

Rails.application.routes.draw do
  mount Analytics::Engine => ''
end
