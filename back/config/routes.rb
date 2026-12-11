# frozen_string_literal: true

Rails.application.routes.draw do
  # Doorkeeper serves only JSON here. Its HTML controllers are dropped:
  # - authorizations: replaced by the SPA consent screen (McpServer::WebApi::V1::OauthAuthorizationsController)
  # - applications / authorized_applications: client creation is handled by RFC 7591
  #   Dynamic Client Registration (oauth/registrations), so the admin HTML UI is unused.
  # This leaves the token/introspect/revoke endpoints, which are JSON.
  use_doorkeeper do
    skip_controllers :authorizations, :applications, :authorized_applications
  end

  # RFC 7591 Dynamic Client Registration + RFC 8414 Authorization Server Metadata
  # + RFC 9728 Protected Resource Metadata (with /mcp-suffixed variants that MCP
  # clients try when the resource lives at a non-root path).
  namespace :oauth do
    resources :registrations, only: :create, format: :json
  end
  get '.well-known/oauth-authorization-server', to: 'oauth/metadata#authorization_server'
  get '.well-known/oauth-authorization-server/mcp', to: 'oauth/metadata#authorization_server'
  get '.well-known/oauth-protected-resource', to: 'oauth/metadata#protected_resource'
  get '.well-known/oauth-protected-resource/mcp', to: 'oauth/metadata#protected_resource'

  mount EmailCampaigns::Engine => '', as: 'email_campaigns'
  mount Frontend::Engine => '', as: 'frontend'
  mount Onboarding::Engine => '', as: 'onboarding'
  mount Polls::Engine => '', as: 'polls'
  mount Seo::Engine => '', as: 'seo'
  mount Surveys::Engine => '', as: 'surveys'
  mount Volunteering::Engine => '', as: 'volunteering'
  mount Webhooks::Engine => '', as: 'webhooks'

  namespace :web_api, defaults: { format: :json } do
    namespace :v1 do
      # The OAuth consent screen and MCP authorization management endpoints live in
      # the MCP engine. See McpServer::Engine routes and
      # McpServer::WebApi::V1::{OauthAuthorizations,McpAuthorizations}Controller.

      concern :reactable do
        resources :reactions, except: [:update], shallow: true
      end

      concern :followable do
        resources :followers, only: [:create]
      end
      concern :spam_reportable do
        resources :spam_reports, shallow: true
      end
      concern :permissionable do
        # We named the param :permission_action, bc :action is already taken (controller action).
        resources :permissions, param: :permission_action do
          get 'requirements', on: :member
          get 'custom_fields', on: :member
          get 'custom_field_options', on: :member
          get 'access_denied_explanation', on: :member
          patch 'override', on: :member
          patch 'inherit', on: :member
          resources :permissions_custom_fields, shallow: true do
            patch 'reorder', on: :member
          end
        end
      end

      concern :file_attachable do |options|
        unless options.key?(:attachable_type)
          raise 'attachable_type option is required for concern :file_attachable'
        end

        resources :file_attachments,
          controller: 'files/file_attachments',
          only: %i[index create],
          defaults: { attachable_type: options[:attachable_type], concern: :file_attachable }
      end

      concerns :permissionable # for the global permission scope (with parent_param = nil)

      resources :activities, only: [:index]

      resources :ideas,
        except: %i[create],
        concerns: %i[reactable spam_reportable followable permissionable],
        defaults: { reactable: 'Idea', spam_reportable: 'Idea', followable: 'Idea', parent_param: :idea_id } do
        concerns :file_attachable, attachable_type: 'Idea'

        resources :images, defaults: { container_type: 'Idea' }
        resources :files, defaults: { container_type: 'Idea' }
        resources :cosponsorships, defaults: { container_type: 'Idea' } do
          patch 'accept', on: :member
        end
        resource :answers, only: [:update], controller: 'idea_answers' do
          get :edits
        end

        get :as_xlsx, on: :collection, action: 'index_xlsx'
        get :mini, on: :collection, action: 'index_mini'
        get :survey_submissions, on: :collection, action: 'index_survey_submissions'
        get 'by_slug/:slug', on: :collection, to: 'ideas#by_slug'
        get :as_markers, on: :collection, action: 'index_idea_markers'
        get :filter_counts, on: :collection
        delete :bulk_destroy, on: :collection
        post :restore, on: :member, to: 'deleted_ideas#restore'
        post :bulk_restore, on: :collection, to: 'deleted_ideas#bulk_restore'
        delete :destroy_permanently, on: :member, to: 'deleted_ideas#destroy'
        delete :bulk_destroy_permanently, on: :collection, to: 'deleted_ideas#bulk_destroy'
        patch 'spam_checks/dismiss', on: :collection, to: 'spam_checks#dismiss'
        patch 'bulk_tags', on: :collection, to: 'idea_tags#bulk_update'
        get 'draft/:phase_id', on: :collection, to: 'ideas#draft_by_phase'

        resources :official_feedback, shallow: true
        resources :comments, shallow: true,
          concerns: %i[reactable spam_reportable],
          defaults: { reactable: 'Comment', spam_reportable: 'Comment' } do
          get :children, on: :member
          post :mark_as_deleted, on: :member
        end
        resources :internal_comments, except: [:destroy], shallow: true do
          get :children, on: :member
          patch :mark_as_deleted, on: :member
        end
        get 'comments/as_xlsx', on: :collection, to: 'comments#index_xlsx'

        resources :authoring_assistance_responses, only: %i[create]
        get :as_xlsx, on: :member, action: 'show_xlsx'
        resources :exposures, controller: 'idea_exposures', only: %i[create]
      end

      resources :background_jobs, only: %i[index]
      resources :jobs, only: %i[index show]

      resources :idea_statuses do
        patch 'reorder', on: :member
      end

      resources :location, only: [] do
        get :autocomplete, on: :collection
        get :geocode, on: :collection
        get :reverse_geocode, on: :collection
      end

      # auth
      post 'user_token' => 'user_token#create'
      delete 'user_token' => 'user_token#destroy'
      post 'user_token_phone' => 'user_token#create_phone'

      resources :users, only: %i[index create update destroy] do
        collection do
          get :me
          get 'me/ping', action: 'ping'
          get 'me/intercom_token', action: 'intercom_token'
          post 'me/early_access_declines', action: 'decline_early_access'
          get 'me/userjot_identity', action: 'userjot_identity'
          get :seats
          get :billed_admins
          get :billed_moderators
          get :as_xlsx, action: 'index_xlsx'

          post 'reset_password_email' => 'reset_password#reset_password_email'
          post 'reset_password' => 'reset_password#reset_password'
          post 'update_password'
          post 'check_email'
          post 'check_phone'
          post 'create_phone'

          get 'by_invite/:token', to: 'users#by_invite'
          get 'blocked_count'
          get 'email_bounced_count'
          get :check_if_exceeds_seats
        end

        member do
          patch :block, :unblock
          get 'ideas_count'
          get 'comments_count'
          get 'participation_stats'
        end

        scope module: 'verification' do
          get 'me/locked_attributes', on: :collection, to: 'locked_attributes#index'
        end

        resources :comments, only: [:index], controller: 'user_comments'
      end

      get 'users/:attendee_id/events', to: 'events#index'
      get 'users/:id', to: 'users#show', constraints: { id: /\b(?!custom_fields|me)\b\S+/ }

      scope path: 'user' do
        post 'request_code_email', to: 'request_codes#request_code_email'
        post 'request_code_new_email', to: 'request_codes#request_code_new_email'
        post 'request_code_merge_account', to: 'request_codes#request_code_merge_account'
        post 'request_code_phone', to: 'request_codes#request_code_phone'
        post 'request_code_new_phone', to: 'request_codes#request_code_new_phone'
        post 'request_reconfirm_code_email', to: 'request_codes#request_reconfirm_code_email'
        post 'request_reconfirm_code_phone', to: 'request_codes#request_reconfirm_code_phone'

        post 'confirm_code_email', to: 'confirmations#confirm_code_email'
        post 'confirm_code_new_email', to: 'confirmations#confirm_code_new_email'
        post 'confirm_code_merge_account', to: 'confirmations#confirm_code_merge_account'
        post 'confirm_code_phone', to: 'confirmations#confirm_code_phone'
        post 'confirm_code_new_phone', to: 'confirmations#confirm_code_new_phone'
        post 'reconfirm_code_email', to: 'confirmations#reconfirm_code_email'
        post 'reconfirm_code_phone', to: 'confirmations#reconfirm_code_phone'
      end

      resources :global_topics do
        patch 'reorder', on: :member

        resources :followers, only: [:create], defaults: { followable: 'GlobalTopic' }
      end

      resources :default_input_topics do
        patch 'move', on: :member
      end

      resources :areas do
        patch 'reorder', on: :member

        resources :followers, only: [:create], defaults: { followable: 'Area' }
        collection do
          get 'with_visible_projects_counts', to: 'areas#with_visible_projects_counts'
        end
      end

      resources :followers, except: %i[create update]

      resource :app_configuration, only: %i[show update]

      # Constraint allows dots in email (prevents Rails treating top level domain as format)
      resources :email_bans, only: %i[show destroy], param: :email, constraints: { email: %r{[^/]+} } do
        get :count, on: :collection
      end

      resources :static_pages do
        concerns :file_attachable, attachable_type: 'StaticPage'
        resources :files, defaults: { container_type: 'StaticPage' }, shallow: false
        get 'by_slug/:slug', on: :collection, to: 'static_pages#by_slug'
      end

      resources :nav_bar_items, only: %i[index create update destroy] do
        get 'removed_default_items', on: :collection
        patch 'reorder', on: :member
      end

      # Events and phases are split in two because we cannot have a non-shallow
      # resource (i.e. files) nested in a shallow resource. File resources have
      # to be shallow so we can determine their container class. See e.g.
      # https://github.com/rails/rails/pull/24405

      resources :events, only: %i[index show edit update destroy] do
        concerns :file_attachable, attachable_type: 'Event'

        resources :files, defaults: { container_type: 'Event' }, shallow: false
        resources :images, defaults: { container_type: 'Event' }
        resources :attendances, module: 'events', only: %i[create index]
        get :attendees_xlsx, on: :member, action: 'attendees_xlsx'
      end
      resources :event_attendances, only: %i[destroy], controller: 'events/attendances'

      resources :phases, only: %i[show show_mini edit update destroy], concerns: :permissionable, defaults: { parent_param: :phase_id } do
        concerns :file_attachable, attachable_type: 'Phase'

        member do
          post 'review_setup_card'
          get 'survey_results'
          get 'input_response_fields'
          post 'input_responses_pdf'
          get 'input_responses_pdf_result'
          post 'input_responses_xlsx'
          get 'common_ground_results'
          get 'sentiment_by_quarter'
          get :as_xlsx, action: 'index_xlsx'
          get :mini, action: 'show_mini'
          get 'submission_count'
          get 'progress', action: 'show_progress'
          delete 'inputs', action: 'delete_inputs'
          namespace :idea_feed do
            resources :ideas, only: [:index]
          end
        end

        resources :inputs, only: [:create], controller: 'ideas' do
          post 'copy', on: :collection
          post 'similar', on: :collection, action: 'similar_ideas'
        end
        resources :manual_responses, only: [:create]
        resources :input_review_items, only: %i[index create]
        post 'spam_checks', to: 'spam_checks#scan'

        resource :insights, only: [], controller: 'insights/phase_insights' do
          get '', action: 'show_insights'
          get :voting, action: 'votes_with_grouping'
        end

        resources :files, defaults: { container_type: 'Phase' }, shallow: false
        get 'custom_form', on: :member, controller: 'custom_forms', action: 'show', defaults: { container_type: 'Phase' }
        patch 'custom_form', on: :member, controller: 'custom_forms', action: 'update', defaults: { container_type: 'Phase' }
      end

      resources :projects, concerns: %i[followable], defaults: { followable: 'Project', parent_param: :project_id } do
        concerns :file_attachable, attachable_type: 'Project'

        resources :events, only: %i[new create]
        resources :input_topics, shallow: true do
          patch 'move', on: :member
          post 'merge', on: :member
        end
        resources :phases, only: %i[index new create]
        resources :images, defaults: { container_type: 'Project' }
        resources :files, defaults: { container_type: 'Project' }
        resources :groups_projects, shallow: true, except: [:update]
        resources :moderators, controller: 'moderators/project_moderators', except: [:update]

        collection do
          get 'by_slug/:slug', to: 'projects#by_slug'
          get 'for_areas', action: 'index_for_areas'
          get 'for_topics', action: 'index_for_topics'
          get 'finished_or_archived', action: 'index_finished_or_archived'
          get 'for_followed_item', action: 'index_for_followed_item'
          get 'with_active_participatory_phase', action: 'index_with_active_participatory_phase'
          get 'community_monitor', action: 'community_monitor'
          get 'for_admin', action: 'index_for_admin'
          get 'participant_counts', action: 'participant_counts'
        end

        resource :review, controller: 'project_reviews'

        member do
          post :copy
          post :refresh_preview_token

          get :as_xlsx, action: 'index_xlsx'
          get :votes_by_user_xlsx
          get :votes_by_input_xlsx

          delete :participation_data, action: 'destroy_participation_data'

          get :publication_recipient_count

          get 'custom_form', controller: 'custom_forms', action: 'show', defaults: { container_type: 'Project' }
          patch 'custom_form', controller: 'custom_forms', action: 'update', defaults: { container_type: 'Project' }
        end
      end

      resources :spaces, only: %i[index show create update destroy] do
        resources :moderators, controller: 'moderators/space_moderators', except: %i[update]
      end

      resources :admin_publications, only: %i[index show] do
        patch 'reorder', on: :member
        get 'select_and_order_by_ids', on: :collection, action: 'index_select_and_order_by_ids'
        get 'status_counts', on: :collection
        get 'tree_view', on: :collection
      end

      resources :project_folders, controller: 'folders', concerns: [:followable], defaults: { followable: 'ProjectFolders::Folder' } do
        concerns :file_attachable, attachable_type: 'ProjectFolders::Folder'
        resources :moderators, controller: 'moderators/folder_moderators', except: %i[update]
        resources :images, controller: '/web_api/v1/images', defaults: { container_type: 'ProjectFolder' }
        resources :files, controller: '/web_api/v1/files', defaults: { container_type: 'ProjectFolder' }
        get 'by_slug/:slug', on: :collection, to: 'folders#by_slug'
        get 'for_admin', on: :collection, action: 'index_for_admin'
      end

      resources :notifications, only: %i[index show] do
        post 'mark_read', on: :member
        post 'mark_all_read', on: :collection
      end

      resources :groups do
        resources :memberships, shallow: true, except: [:update] do
          get :users_search, on: :collection
          get 'by_user_id/:user_id', on: :collection, to: 'memberships#show_by_user_id'
          delete 'by_user_id/:user_id', on: :collection, to: 'memberships#destroy_by_user_id'
        end
        get 'by_slug/:slug', on: :collection, to: 'groups#by_slug'
      end

      resources :invites do
        post 'by_token/:token/accept', on: :collection, to: 'invites#accept'
        get :example_xlsx, on: :collection
        get :as_xlsx, on: :collection, action: 'index_xlsx'
        post 'resend', on: :collection, to: 'invites#resend'
      end

      resources :invites_imports, controller: 'invites/invites_imports', only: %i[show count_new_seats count_new_seats_xlsx] do
        post :bulk_create, on: :collection
        post :bulk_create_xlsx, on: :collection
        post :count_new_seats, on: :collection # it is POST to make it similar to other bulk_create_ and count_new_ actions
        post :count_new_seats_xlsx, on: :collection # it is POST because we need to send a file in body
      end

      resources :custom_field_option_images, only: %i[show create update destroy], controller: :images, defaults: { container_type: 'CustomFieldOption' }

      resources :experiments, only: %i[index create]

      resources :pulse_checks, only: [] do
        post :show_next, on: :collection
        patch :answer, on: :member
        patch :dismiss, on: :member
      end

      scope 'stats' do
        with_options controller: 'stats_users' do
          get 'users_count'
        end

        with_options controller: 'stats_ideas' do
          get 'ideas_by_topic'
          get 'ideas_by_project'

          get 'ideas_by_topic_as_xlsx'
          get 'ideas_by_project_as_xlsx'
        end

        with_options controller: 'stats_comments' do
          get 'comments_by_topic'
          get 'comments_by_project'

          get 'comments_by_topic_as_xlsx'
          get 'comments_by_project_as_xlsx'
        end

        with_options controller: 'stats_reactions' do
          get 'reactions_by_topic'
          get 'reactions_by_project'

          get 'reactions_by_topic_as_xlsx'
          get 'reactions_by_project_as_xlsx'
        end
      end

      scope 'mentions', controller: 'mentions' do
        get 'users'
      end

      resources :baskets, except: %i[index create] do
        resources :baskets_ideas, shallow: true
      end
      put 'baskets/ideas/:idea_id', to: 'baskets_ideas#upsert'

      resources :avatars, only: %i[index show]
      get 'impact_stats', to: 'impact_stats#show'

      resources :ideas_phases, only: %i[show]
      resources :input_review_items, only: %i[show] do
        member do
          post :rerun
          post :decide
          post :reject
        end
      end

      resources :id_methods, only: [:index] do
        get :first_enabled_verification_method, on: :collection
        IdMethodService.new
          .all_methods
          .select { |vm| vm.verification_method_type == :manual_sync }
          .each do |vm|
          post "#{vm.name}/verification", to: 'verification/verifications#create', on: :collection, defaults: { method_name: vm.name }
        end
      end

      # Somewhat confusingly, custom_fields are accessed separately as a
      # resource as either user custom_fields (in separate engine) or input
      # custom_fields (nested under projects/phases). custom_field_bins and
      # custom_field_options behave exactly the same for both types of custom
      # fields, so we define them here and mount them under the otherwise empty
      # custom_fields route.
      resources :custom_fields, only: [] do
        resources :custom_field_bins, only: %i[index show], shallow: true
        resources :custom_field_options, controller: '/web_api/v1/custom_field_options', shallow: true do
          patch 'reorder', on: :member
        end
      end

      resources :files, controller: 'files/files' do
        get 'preview', on: :member, to: 'files/previews#show'
        resources :attachments, controller: 'files/file_attachments', only: %i[index]
        get 'transcript', on: :member, to: 'files/transcripts#show'
      end

      resources :file_attachments, controller: 'files/file_attachments'

      resources :ai_assistant_conversations, only: %i[index show create], controller: 'ai_assistant/conversations' do
        resources :messages, only: %i[create], controller: 'ai_assistant/messages'
      end
      resources :ai_assistant_tool_calls, only: [], controller: 'ai_assistant/tool_calls' do
        post :approve, on: :member
        post :reject, on: :member
        post :answer, on: :member
      end
    end
  end

  get '/auth/:provider/callback', to: 'omniauth_callback#create'
  post '/auth/:provider/callback', to: 'omniauth_callback#create'
  get '/auth/failure', to: 'omniauth_callback#failure'
  post '/auth/failure', to: 'omniauth_callback#failure'
  get '/auth/:provider/spslo', to: 'omniauth_callback#spslo'
end
