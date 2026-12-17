# frozen_string_literal: true

AdminApi::Engine.routes.draw do
  resources :tenants do
    get :by_host, on: :collection
    get :settings_schema, on: :collection
    get :style_schema, on: :collection
    get :templates, on: :collection
    patch :remove_locale, on: :member
  end

  resources :projects, only: [:index] do
    get :widget_projects, on: :collection
    get :template_export, on: :member
    post :template_import, on: :collection
    resources :phases, only: [:index]
    get :participants_count, controller: 'participants', on: :member
    get :project_description_layout_multiloc, controller: 'content_builder_layouts', on: :member
  end

  resources :users, only: %i[index create update show] do
    get :by_email, on: :collection
    get :jwt_token, on: :member
    delete :bulk_delete_by_emails_or_ids, on: :collection
  end

  resources :jobs, only: [:show]

  resources :areas, only: [:index]

  resources :invites, only: [:create]

  resources :ideas, only: %i[index show]

  get 'community_monitor/widget_question', to: 'community_monitor#widget_question'

  post '/graphql', to: 'graphql#execute'

  # For other Go Vocal services, with a service token (see AdminApi::V2::BaseController).
  namespace :v2 do
    resources :tenants, only: [:show] do
      resource :community_monitor_survey, only: [:show], path: 'community_monitor/survey'
      patch 'community_monitor/survey', to: 'community_monitor_surveys#update'
      resources :community_monitor_scores, only: [:index], path: 'community_monitor/scores'
      get 'community_monitor/health', to: 'community_monitor_health#show'
      get 'community_monitor/questions/:question_id/comments', to: 'community_monitor_comments#index'
      resources :projects, only: %i[index create]
      resources :areas, only: [:index]
    end

    # A catch-all, so that each 404 of `/admin_api/v2` has `Cache-Control: no-store`.
    not_found = lambda do |_env|
      headers = { 'content-type' => 'application/json; charset=utf-8', 'cache-control' => 'no-store' }
      [404, headers, ['{"error":{"code":"not_found"}}']]
    end
    match '(*path)', via: :all, to: not_found, as: :not_found
  end
end

Rails.application.routes.draw do
  mount AdminApi::Engine => '/admin_api', as: 'admin_api', defaults: { format: :json }
end
