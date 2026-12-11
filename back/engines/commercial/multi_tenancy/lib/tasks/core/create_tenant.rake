# frozen_string_literal: true

namespace :cl2_back do
  desc 'Create a tenant with given host and optional template'
  task :create_tenant, %i[host template locales] => [:environment] do |_t, args|
    host = args[:host] || raise("Please provide the 'host' arg")
    tenant_template = args[:template] || 'e2etests_template'
    # Without an explicit list, the tenant gets the default locales plus the
    # locales the template requires. A template cannot be applied to a tenant
    # that misses one of its locales.
    locales = args[:locales]&.split(';')&.map(&:strip)
    locales ||= %w[en nl-BE nl-NL fr-BE] | MultiTenancy::Templates::Utils.new.required_locales(tenant_template)
    Tenant.find_by(host: host)&.destroy!

    settings = SettingsService.new.minimal_required_settings(
      locales: locales,
      lifecycle_stage: 'not_applicable'
    ).deep_merge(
      {
        core: {
          organization_name: {
            'en' => 'Wonderville',
            'nl-BE' => 'Mirakelgem'
          },
          enter_email_helper_text: {
            en: 'If you don\'t want to register, use hello@govocal.com/democrazy as email/password'
          },
          maximum_admins_number: 2,
          maximum_moderators_number: 2,
          additional_admins_number: 2,
          additional_moderators_number: 1,
          allow_sharing: true
        },
        maps: {
          enabled: true,
          allowed: true,
          map_center: {
            lat: '50.8503',
            long: '4.3517'
          },
          zoom_level: 12
        },
        custom_maps: {
          enabled: true,
          allowed: true
        },
        esri_integration: {
          enabled: true,
          allowed: true
        },
        permissions_custom_fields: {
          enabled: true,
          allowed: true
        },
        anonymous_participation: {
          enabled: true,
          allowed: true
        },
        custom_idea_statuses: {
          enabled: true,
          allowed: true
        },
        blocking_profanity: {
          enabled: true,
          allowed: true
        },
        password_login: {
          enabled: true,
          allowed: true,
          minimum_length: 8
        },
        pages: {
          allowed: true,
          enabled: true
        },
        intercom: {
          enabled: true,
          allowed: true
        },
        community_monitor: {
          enabled: true,
          allowed: true
        },
        segment: {
          enabled: false,
          allowed: false
        },
        planhat: {
          enabled: false,
          allowed: false
        },
        satismeter: {
          enabled: false,
          allowed: true
        },
        google_tag_manager: {
          enabled: false,
          allowed: false
        },
        matomo: {
          enabled: true,
          allowed: true,
          product_site_id: ENV.fetch('MATOMO_PRODUCT_SITE_ID', ''),
          tenant_site_id: ENV.fetch('DEFAULT_MATOMO_TENANT_SITE_ID', '')
        },
        surveys: {
          enabled: true,
          allowed: true
        },
        typeform_surveys: {
          enabled: true,
          allowed: true
        },
        google_forms_surveys: {
          enabled: true,
          allowed: true
        },
        surveymonkey_surveys: {
          enabled: true,
          allowed: true
        },
        survey_xact_surveys: {
          enabled: true,
          allowed: true
        },
        enalyzer_surveys: {
          enabled: true,
          allowed: true
        },
        qualtrics_surveys: {
          enabled: true,
          allowed: true
        },
        smart_survey_surveys: {
          enabled: true,
          allowed: true
        },
        microsoft_forms_surveys: {
          enabled: true,
          allowed: true
        },
        snap_survey_surveys: {
          enabled: true,
          allowed: true
        },
        konveio_document_annotation: {
          enabled: true,
          allowed: true
        },
        polls: {
          enabled: true,
          allowed: true
        },
        id_config: {
          allowed: true,
          enabled: true,
          id_methods: [
            {
              name: 'bogus'
            },
            {
              name: 'fake_sso'
            }
          ]
        },
        project_preview_link: {
          enabled: true,
          allowed: true
        },
        smart_groups: {
          enabled: true,
          allowed: true
        },
        moderation: {
          enabled: true,
          allowed: true
        },
        flag_inappropriate_content: {
          enabled: true,
          allowed: true
        },
        prescreening_flagged_only: {
          enabled: false,
          allowed: false
        },
        disable_disliking: {
          enabled: true,
          allowed: true
        },
        report_builder: {
          enabled: true,
          allowed: true
        },
        form_mapping: {
          enabled: true,
          allowed: true
        },
        input_form_answer_filters: {
          enabled: true,
          allowed: true
        },
        posthog_integration: {
          enabled: false,
          allowed: false
        },
        posthog_user_tracking: {
          enabled: false,
          allowed: false
        },
        user_blocking: {
          enabled: false,
          allowed: false,
          duration: 90
        },
        public_api_tokens: {
          enabled: true,
          allowed: true
        },
        internal_commenting: {
          enabled: false,
          allowed: false
        },
        follow: {
          enabled: true,
          allowed: true
        },
        user_session_recording: {
          enabled: false,
          allowed: false
        },
        analysis: {
          enabled: true,
          allowed: true
        },
        large_summaries: {
          enabled: true,
          allowed: true
        },
        ask_a_question: {
          enabled: true,
          allowed: true
        },
        advanced_autotagging: {
          enabled: true,
          allowed: true
        },
        auto_insights: {
          enabled: true,
          allowed: true
        },
        report_data_grouping: {
          enabled: true,
          allowed: true
        },
        multi_language_platform: {
          enabled: true,
          allowed: true
        },
        customisable_homepage_banner: {
          enabled: true,
          allowed: true
        },
        project_review: {
          enabled: true,
          allowed: true
        },
        project_scheduling: {
          enabled: true,
          allowed: true
        },
        platform_templates: {
          enabled: false,
          allowed: false
        },
        project_library: {
          enabled: false,
          allowed: false
        },
        common_ground: {
          enabled: true,
          allowed: true
        },
        idea_feed: {
          enabled: true,
          allowed: true
        },
        nested_input_topics: {
          enabled: true,
          allowed: true
        },
        live_auto_input_topics: {
          enabled: true,
          allowed: true
        },
        data_repository_transcription: {
          enabled: true,
          allowed: true
        },
        data_repository_ai_analysis: {
          enabled: true,
          allowed: true
        },
        project_planning_calendar: {
          enabled: true,
          allowed: true
        },
        participation_location_tracking: {
          enabled: false,
          allowed: false
        },
        participation_device_tracking: {
          enabled: false,
          allowed: false
        },
        spaces: {
          enabled: true,
          allowed: true
        },
        mcp_server: {
          enabled: true,
          allowed: true
        },
        html_block_in_content_builder: {
          enabled: true,
          allowed: true
        },
        sms: {
          enabled: true,
          allowed: true,
          use_test_mode: true
        },
        sms_login: {
          enabled: true,
          allowed: true
        },
        sms_manual_campaigns: {
          enabled: true,
          allowed: true,
          messages_purchased: 10_000
        },
        configurable_dropdown: {
          enabled: true,
          allowed: true
        },
        project_backoffice_redesign: {
          enabled: false,
          allowed: true
        },
        input_review_queue: {
          enabled: false,
          allowed: true
        },
        advanced_survey_logic: {
          enabled: true,
          allowed: true
        },
        userjot: {
          enabled: true,
          allowed: true
        },
        themed_widgets: {
          enabled: true,
          allowed: true,
          widget_theme: 'friendly'
        }
      }
    )

    tenant_attrs = { name: host, host: host }
    config_attrs = {
      logo: Rails.root.join('spec/fixtures/logo.png').open,
      settings: settings
    }.with_indifferent_access

    _success, tenant, _app_config = MultiTenancy::TenantService.new.initialize_with_template(
      tenant_attrs, config_attrs, tenant_template, apply_template_sync: true
    )

    tenant.switch do
      UserService.create_in_tenant_template!(
        roles: [{ type: 'admin' }],
        first_name: 'Citizen',
        last_name: 'Lab',
        email: 'hello@govocal.com',
        password: 'democrazy',
        locale: tenant.configuration.settings('core', 'locales')&.first || 'en',
        registration_completed_at: Time.zone.now
      )
      admin = User.find_by(email: 'admin@govocal.com')
      UserService.update_in_tenant_template!(admin) if admin
      Analytics::PopulateDimensionsService.run

      # Otherwise the first admin request that needs the community monitor creates it, and that
      # request saves every setting as it read them at its start, reverting any change saved
      # meanwhile — such as an e2e spec switching a feature on.
      CommunityMonitorService.new.create_and_set_project
    end

    MultiTenancy::TenantService.new.finalize_creation(tenant)
  end
end
