SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

ALTER TABLE IF EXISTS ONLY public.analysis_questions DROP CONSTRAINT IF EXISTS fk_rails_ff62676629;
ALTER TABLE IF EXISTS ONLY public.project_reviews DROP CONSTRAINT IF EXISTS fk_rails_fdbeb12ddd;
ALTER TABLE IF EXISTS ONLY public.idea_exposures DROP CONSTRAINT IF EXISTS fk_rails_fd29df3731;
ALTER TABLE IF EXISTS ONLY public.events_attendances DROP CONSTRAINT IF EXISTS fk_rails_fba307ba3b;
ALTER TABLE IF EXISTS ONLY public.confirmations DROP CONSTRAINT IF EXISTS fk_rails_f8bd36e66a;
ALTER TABLE IF EXISTS ONLY public.files_projects DROP CONSTRAINT IF EXISTS fk_rails_f5c8c46abb;
ALTER TABLE IF EXISTS ONLY public.comments DROP CONSTRAINT IF EXISTS fk_rails_f44b1e3c8a;
ALTER TABLE IF EXISTS ONLY public.cosponsorships DROP CONSTRAINT IF EXISTS fk_rails_f32533b783;
ALTER TABLE IF EXISTS ONLY public.report_builder_published_graph_data_units DROP CONSTRAINT IF EXISTS fk_rails_f21a19c203;
ALTER TABLE IF EXISTS ONLY public.notifications DROP CONSTRAINT IF EXISTS fk_rails_f1d8986d29;
ALTER TABLE IF EXISTS ONLY public.custom_field_bins DROP CONSTRAINT IF EXISTS fk_rails_f09b1bc4cd;
ALTER TABLE IF EXISTS ONLY public.file_attachments DROP CONSTRAINT IF EXISTS fk_rails_f06e641e03;
ALTER TABLE IF EXISTS ONLY public.project_imports DROP CONSTRAINT IF EXISTS fk_rails_efff220342;
ALTER TABLE IF EXISTS ONLY public.oauth_access_tokens DROP CONSTRAINT IF EXISTS fk_rails_ee63f25419;
ALTER TABLE IF EXISTS ONLY public.static_pages_global_topics DROP CONSTRAINT IF EXISTS fk_rails_edc8786515;
ALTER TABLE IF EXISTS ONLY public.polls_response_options DROP CONSTRAINT IF EXISTS fk_rails_e871bf6e26;
ALTER TABLE IF EXISTS ONLY public.nav_bar_items DROP CONSTRAINT IF EXISTS fk_rails_e8076fb9f6;
ALTER TABLE IF EXISTS ONLY public.custom_field_bins DROP CONSTRAINT IF EXISTS fk_rails_e6f48b841d;
ALTER TABLE IF EXISTS ONLY public.analysis_comments_summaries DROP CONSTRAINT IF EXISTS fk_rails_e51f754cf7;
ALTER TABLE IF EXISTS ONLY public.project_imports DROP CONSTRAINT IF EXISTS fk_rails_e32dbeb2df;
ALTER TABLE IF EXISTS ONLY public.permissions_custom_fields DROP CONSTRAINT IF EXISTS fk_rails_e211dc8f99;
ALTER TABLE IF EXISTS ONLY public.form_logic_rules DROP CONSTRAINT IF EXISTS fk_rails_e1bb306f8a;
ALTER TABLE IF EXISTS ONLY public.baskets_ideas DROP CONSTRAINT IF EXISTS fk_rails_dfb57cbce2;
ALTER TABLE IF EXISTS ONLY public.files_projects DROP CONSTRAINT IF EXISTS fk_rails_df4dbb0098;
ALTER TABLE IF EXISTS ONLY public.form_logic_rules DROP CONSTRAINT IF EXISTS fk_rails_dea9719106;
ALTER TABLE IF EXISTS ONLY public.project_reviews DROP CONSTRAINT IF EXISTS fk_rails_de7c38cbc4;
ALTER TABLE IF EXISTS ONLY public.idea_answer_edits DROP CONSTRAINT IF EXISTS fk_rails_dde51bd223;
ALTER TABLE IF EXISTS ONLY public.official_feedbacks DROP CONSTRAINT IF EXISTS fk_rails_ddd7e21dfa;
ALTER TABLE IF EXISTS ONLY public.impact_tracking_pageviews DROP CONSTRAINT IF EXISTS fk_rails_dd3b2cc184;
ALTER TABLE IF EXISTS ONLY public.project_folders_images DROP CONSTRAINT IF EXISTS fk_rails_dcbc962cfe;
ALTER TABLE IF EXISTS ONLY public.analysis_summaries DROP CONSTRAINT IF EXISTS fk_rails_dbd13460f0;
ALTER TABLE IF EXISTS ONLY public.projects_global_topics DROP CONSTRAINT IF EXISTS fk_rails_db7813bfef;
ALTER TABLE IF EXISTS ONLY public.analysis_moved_taggings DROP CONSTRAINT IF EXISTS fk_rails_da824572eb;
ALTER TABLE IF EXISTS ONLY public.ideas_input_topics DROP CONSTRAINT IF EXISTS fk_rails_d68de6da88;
ALTER TABLE IF EXISTS ONLY public.groups_projects DROP CONSTRAINT IF EXISTS fk_rails_d6353758d5;
ALTER TABLE IF EXISTS ONLY public.idea_answer_edits DROP CONSTRAINT IF EXISTS fk_rails_d5c9e53973;
ALTER TABLE IF EXISTS ONLY public.static_pages_spaces DROP CONSTRAINT IF EXISTS fk_rails_d41f96bbfb;
ALTER TABLE IF EXISTS ONLY public.projects DROP CONSTRAINT IF EXISTS fk_rails_d1892257e3;
ALTER TABLE IF EXISTS ONLY public.webhooks_subscriptions DROP CONSTRAINT IF EXISTS fk_rails_d182afe5ca;
ALTER TABLE IF EXISTS ONLY public.email_bans DROP CONSTRAINT IF EXISTS fk_rails_d15949a47c;
ALTER TABLE IF EXISTS ONLY public.jobs_trackers DROP CONSTRAINT IF EXISTS fk_rails_cfd1ddfa6b;
ALTER TABLE IF EXISTS ONLY public.ai_assistant_tool_calls DROP CONSTRAINT IF EXISTS fk_rails_ce20ecefd4;
ALTER TABLE IF EXISTS ONLY public.analytics_dimension_locales_fact_visits DROP CONSTRAINT IF EXISTS fk_rails_cd2a592e7b;
ALTER TABLE IF EXISTS ONLY public.analysis_taggings DROP CONSTRAINT IF EXISTS fk_rails_cc8b68bfb4;
ALTER TABLE IF EXISTS ONLY public.analysis_insights DROP CONSTRAINT IF EXISTS fk_rails_cc6c7b26fc;
ALTER TABLE IF EXISTS ONLY public.idea_relations DROP CONSTRAINT IF EXISTS fk_rails_cc0f7451f3;
ALTER TABLE IF EXISTS ONLY public.reactions DROP CONSTRAINT IF EXISTS fk_rails_c9b3bef597;
ALTER TABLE IF EXISTS ONLY public.idea_import_files DROP CONSTRAINT IF EXISTS fk_rails_c93392afae;
ALTER TABLE IF EXISTS ONLY public.email_campaigns_deliveries DROP CONSTRAINT IF EXISTS fk_rails_c87ec11171;
ALTER TABLE IF EXISTS ONLY public.notifications DROP CONSTRAINT IF EXISTS fk_rails_c76d81b062;
ALTER TABLE IF EXISTS ONLY public.invites_imports DROP CONSTRAINT IF EXISTS fk_rails_c5f42488d1;
ALTER TABLE IF EXISTS ONLY public.custom_field_matrix_statements DROP CONSTRAINT IF EXISTS fk_rails_c379cdcd80;
ALTER TABLE IF EXISTS ONLY public.idea_images DROP CONSTRAINT IF EXISTS fk_rails_c349bb4ac3;
ALTER TABLE IF EXISTS ONLY public.ideas DROP CONSTRAINT IF EXISTS fk_rails_c32c787647;
ALTER TABLE IF EXISTS ONLY public.analysis_moved_taggings DROP CONSTRAINT IF EXISTS fk_rails_c105b9c56a;
ALTER TABLE IF EXISTS ONLY public.jobs_trackers DROP CONSTRAINT IF EXISTS fk_rails_bede8fb214;
ALTER TABLE IF EXISTS ONLY public.analysis_background_tasks DROP CONSTRAINT IF EXISTS fk_rails_bde9116e72;
ALTER TABLE IF EXISTS ONLY public.ideas_phases DROP CONSTRAINT IF EXISTS fk_rails_bd36415a82;
ALTER TABLE IF EXISTS ONLY public.project_folders_files DROP CONSTRAINT IF EXISTS fk_rails_bc5577641e;
ALTER TABLE IF EXISTS ONLY public.polls_options DROP CONSTRAINT IF EXISTS fk_rails_bb813b4549;
ALTER TABLE IF EXISTS ONLY public.static_page_files DROP CONSTRAINT IF EXISTS fk_rails_b8d87c000f;
ALTER TABLE IF EXISTS ONLY public.notifications DROP CONSTRAINT IF EXISTS fk_rails_b894d506a0;
ALTER TABLE IF EXISTS ONLY public.notifications DROP CONSTRAINT IF EXISTS fk_rails_b82ab32ac2;
ALTER TABLE IF EXISTS ONLY public.oauth_access_grants DROP CONSTRAINT IF EXISTS fk_rails_b4b53e07b8;
ALTER TABLE IF EXISTS ONLY public.official_feedbacks DROP CONSTRAINT IF EXISTS fk_rails_b4a1624855;
ALTER TABLE IF EXISTS ONLY public.custom_field_options DROP CONSTRAINT IF EXISTS fk_rails_b48da9e6c7;
ALTER TABLE IF EXISTS ONLY public.baskets DROP CONSTRAINT IF EXISTS fk_rails_b3d04c10d5;
ALTER TABLE IF EXISTS ONLY public.phases DROP CONSTRAINT IF EXISTS fk_rails_b0efe660f5;
ALTER TABLE IF EXISTS ONLY public.analysis_tags DROP CONSTRAINT IF EXISTS fk_rails_afc2d02258;
ALTER TABLE IF EXISTS ONLY public.idea_exposures DROP CONSTRAINT IF EXISTS fk_rails_ad985054f0;
ALTER TABLE IF EXISTS ONLY public.project_reviews DROP CONSTRAINT IF EXISTS fk_rails_ac7bc0a42f;
ALTER TABLE IF EXISTS ONLY public.maps_layers DROP CONSTRAINT IF EXISTS fk_rails_abbf8658b2;
ALTER TABLE IF EXISTS ONLY public.files_previews DROP CONSTRAINT IF EXISTS fk_rails_ab74281536;
ALTER TABLE IF EXISTS ONLY public.memberships DROP CONSTRAINT IF EXISTS fk_rails_aaf389f138;
ALTER TABLE IF EXISTS ONLY public.analytics_fact_visits DROP CONSTRAINT IF EXISTS fk_rails_a9aa810ecf;
ALTER TABLE IF EXISTS ONLY public.sms_deliveries DROP CONSTRAINT IF EXISTS fk_rails_a7e0804608;
ALTER TABLE IF EXISTS ONLY public.ideas DROP CONSTRAINT IF EXISTS fk_rails_a7a91f1df3;
ALTER TABLE IF EXISTS ONLY public.groups_permissions DROP CONSTRAINT IF EXISTS fk_rails_a5c3527604;
ALTER TABLE IF EXISTS ONLY public.analysis_chats DROP CONSTRAINT IF EXISTS fk_rails_a3a6348fe7;
ALTER TABLE IF EXISTS ONLY public.webhooks_deliveries DROP CONSTRAINT IF EXISTS fk_rails_a3793c8571;
ALTER TABLE IF EXISTS ONLY public.analytics_fact_visits DROP CONSTRAINT IF EXISTS fk_rails_a34b51c948;
ALTER TABLE IF EXISTS ONLY public.notifications DROP CONSTRAINT IF EXISTS fk_rails_a2cfad997d;
ALTER TABLE IF EXISTS ONLY public.projects DROP CONSTRAINT IF EXISTS fk_rails_a2246de8b6;
ALTER TABLE IF EXISTS ONLY public.notifications DROP CONSTRAINT IF EXISTS fk_rails_a2016447bc;
ALTER TABLE IF EXISTS ONLY public.nav_bar_items DROP CONSTRAINT IF EXISTS fk_rails_a1b9ed1ddd;
ALTER TABLE IF EXISTS ONLY public.idea_spam_checks DROP CONSTRAINT IF EXISTS fk_rails_a07846ebe9;
ALTER TABLE IF EXISTS ONLY public.project_folders_folders DROP CONSTRAINT IF EXISTS fk_rails_9fde33dc89;
ALTER TABLE IF EXISTS ONLY public.areas_projects DROP CONSTRAINT IF EXISTS fk_rails_9ecfc9d2b9;
ALTER TABLE IF EXISTS ONLY public.event_images DROP CONSTRAINT IF EXISTS fk_rails_9dd6f2f888;
ALTER TABLE IF EXISTS ONLY public.analytics_fact_visits DROP CONSTRAINT IF EXISTS fk_rails_9b5a82cb55;
ALTER TABLE IF EXISTS ONLY public.memberships DROP CONSTRAINT IF EXISTS fk_rails_99326fb65d;
ALTER TABLE IF EXISTS ONLY public.authoring_assistance_responses DROP CONSTRAINT IF EXISTS fk_rails_98155ccbce;
ALTER TABLE IF EXISTS ONLY public.notifications DROP CONSTRAINT IF EXISTS fk_rails_97eb4c3a35;
ALTER TABLE IF EXISTS ONLY public.files_transcripts DROP CONSTRAINT IF EXISTS fk_rails_94bf1dac11;
ALTER TABLE IF EXISTS ONLY public.static_pages DROP CONSTRAINT IF EXISTS fk_rails_938fbf3a5d;
ALTER TABLE IF EXISTS ONLY public.notifications DROP CONSTRAINT IF EXISTS fk_rails_9268535f02;
ALTER TABLE IF EXISTS ONLY public.content_builder_query_snapshots DROP CONSTRAINT IF EXISTS fk_rails_90d94ea8e1;
ALTER TABLE IF EXISTS ONLY public.pulse_checks DROP CONSTRAINT IF EXISTS fk_rails_90d5040a30;
ALTER TABLE IF EXISTS ONLY public.ai_assistant_tool_calls DROP CONSTRAINT IF EXISTS fk_rails_9096d5810e;
ALTER TABLE IF EXISTS ONLY public.areas DROP CONSTRAINT IF EXISTS fk_rails_901fc7a65b;
ALTER TABLE IF EXISTS ONLY public.areas_projects DROP CONSTRAINT IF EXISTS fk_rails_8fb43a173d;
ALTER TABLE IF EXISTS ONLY public.phase_files DROP CONSTRAINT IF EXISTS fk_rails_8f9b3b56d6;
ALTER TABLE IF EXISTS ONLY public.static_pages_global_topics DROP CONSTRAINT IF EXISTS fk_rails_8e3f01dacd;
ALTER TABLE IF EXISTS ONLY public.user_custom_fields_representativeness_ref_distributions DROP CONSTRAINT IF EXISTS fk_rails_8cabeff294;
ALTER TABLE IF EXISTS ONLY public.ai_assistant_messages DROP CONSTRAINT IF EXISTS fk_rails_8cab434751;
ALTER TABLE IF EXISTS ONLY public.static_pages_spaces DROP CONSTRAINT IF EXISTS fk_rails_8c48617ba6;
ALTER TABLE IF EXISTS ONLY public.idea_relations DROP CONSTRAINT IF EXISTS fk_rails_8a385cdad7;
ALTER TABLE IF EXISTS ONLY public.email_campaigns_campaigns DROP CONSTRAINT IF EXISTS fk_rails_87e592c9f5;
ALTER TABLE IF EXISTS ONLY public.analysis_additional_custom_fields DROP CONSTRAINT IF EXISTS fk_rails_857115261d;
ALTER TABLE IF EXISTS ONLY public.notifications DROP CONSTRAINT IF EXISTS fk_rails_849e0c7eb7;
ALTER TABLE IF EXISTS ONLY public.ideas_phases DROP CONSTRAINT IF EXISTS fk_rails_845d7ca944;
ALTER TABLE IF EXISTS ONLY public.impact_tracking_pageviews DROP CONSTRAINT IF EXISTS fk_rails_82dc979276;
ALTER TABLE IF EXISTS ONLY public.notifications DROP CONSTRAINT IF EXISTS fk_rails_81c11ef894;
ALTER TABLE IF EXISTS ONLY public.projects_global_topics DROP CONSTRAINT IF EXISTS fk_rails_812b6d9149;
ALTER TABLE IF EXISTS ONLY public.report_builder_reports DROP CONSTRAINT IF EXISTS fk_rails_81137213da;
ALTER TABLE IF EXISTS ONLY public.polls_response_options DROP CONSTRAINT IF EXISTS fk_rails_80d00e60ae;
ALTER TABLE IF EXISTS ONLY public.comments DROP CONSTRAINT IF EXISTS fk_rails_7fbb3b1416;
ALTER TABLE IF EXISTS ONLY public.email_campaigns_campaign_email_commands DROP CONSTRAINT IF EXISTS fk_rails_7f284a4f09;
ALTER TABLE IF EXISTS ONLY public.activities DROP CONSTRAINT IF EXISTS fk_rails_7e11bb717f;
ALTER TABLE IF EXISTS ONLY public.analysis_heatmap_cells DROP CONSTRAINT IF EXISTS fk_rails_7a39fbbdee;
ALTER TABLE IF EXISTS ONLY public.nav_bar_items DROP CONSTRAINT IF EXISTS fk_rails_7832d74868;
ALTER TABLE IF EXISTS ONLY public.idea_files DROP CONSTRAINT IF EXISTS fk_rails_7768309984;
ALTER TABLE IF EXISTS ONLY public.analysis_questions DROP CONSTRAINT IF EXISTS fk_rails_74e779db86;
ALTER TABLE IF EXISTS ONLY public.form_logic_rules DROP CONSTRAINT IF EXISTS fk_rails_74b9b0540c;
ALTER TABLE IF EXISTS ONLY public.analysis_additional_custom_fields DROP CONSTRAINT IF EXISTS fk_rails_74744744a6;
ALTER TABLE IF EXISTS ONLY public.groups_projects DROP CONSTRAINT IF EXISTS fk_rails_73e1dee5fd;
ALTER TABLE IF EXISTS ONLY public.oauth_access_tokens DROP CONSTRAINT IF EXISTS fk_rails_732cb83ab7;
ALTER TABLE IF EXISTS ONLY public.ideas DROP CONSTRAINT IF EXISTS fk_rails_730408dafc;
ALTER TABLE IF EXISTS ONLY public.form_logic_rules DROP CONSTRAINT IF EXISTS fk_rails_71dbc553d6;
ALTER TABLE IF EXISTS ONLY public.email_campaigns_campaigns_groups DROP CONSTRAINT IF EXISTS fk_rails_712f4ad915;
ALTER TABLE IF EXISTS ONLY public.sms_deliveries DROP CONSTRAINT IF EXISTS fk_rails_704e460729;
ALTER TABLE IF EXISTS ONLY public.groups_permissions DROP CONSTRAINT IF EXISTS fk_rails_6fa6389d80;
ALTER TABLE IF EXISTS ONLY public.ideas_input_topics DROP CONSTRAINT IF EXISTS fk_rails_6f51315d9b;
ALTER TABLE IF EXISTS ONLY public.ai_assistant_conversations DROP CONSTRAINT IF EXISTS fk_rails_6df1511140;
ALTER TABLE IF EXISTS ONLY public.content_builder_custom_block_versions DROP CONSTRAINT IF EXISTS fk_rails_6cbdf54e32;
ALTER TABLE IF EXISTS ONLY public.ideas DROP CONSTRAINT IF EXISTS fk_rails_6c9ab6d4f8;
ALTER TABLE IF EXISTS ONLY public.analysis_moved_taggings DROP CONSTRAINT IF EXISTS fk_rails_6a32d6f1c4;
ALTER TABLE IF EXISTS ONLY public.report_builder_reports DROP CONSTRAINT IF EXISTS fk_rails_6988c9886e;
ALTER TABLE IF EXISTS ONLY public.idea_imports DROP CONSTRAINT IF EXISTS fk_rails_67f00886f9;
ALTER TABLE IF EXISTS ONLY public.notifications DROP CONSTRAINT IF EXISTS fk_rails_67be9591a3;
ALTER TABLE IF EXISTS ONLY public.idea_imports DROP CONSTRAINT IF EXISTS fk_rails_636c77bdd1;
ALTER TABLE IF EXISTS ONLY public.internal_comments DROP CONSTRAINT IF EXISTS fk_rails_617a7ea994;
ALTER TABLE IF EXISTS ONLY public.analysis_taggings DROP CONSTRAINT IF EXISTS fk_rails_604cfbcd8d;
ALTER TABLE IF EXISTS ONLY public.idea_imports DROP CONSTRAINT IF EXISTS fk_rails_5ea1f11fd5;
ALTER TABLE IF EXISTS ONLY public.ai_assistant_messages DROP CONSTRAINT IF EXISTS fk_rails_5ce890a954;
ALTER TABLE IF EXISTS ONLY public.form_logic_condition_options DROP CONSTRAINT IF EXISTS fk_rails_5b48015e2a;
ALTER TABLE IF EXISTS ONLY public.ideas DROP CONSTRAINT IF EXISTS fk_rails_5ac7668cd3;
ALTER TABLE IF EXISTS ONLY public.analysis_auto_tag_runs DROP CONSTRAINT IF EXISTS fk_rails_59d4c051a4;
ALTER TABLE IF EXISTS ONLY public.content_builder_custom_blocks DROP CONSTRAINT IF EXISTS fk_rails_59b0c3817e;
ALTER TABLE IF EXISTS ONLY public.event_files DROP CONSTRAINT IF EXISTS fk_rails_577d1fb456;
ALTER TABLE IF EXISTS ONLY public.notifications DROP CONSTRAINT IF EXISTS fk_rails_575368d182;
ALTER TABLE IF EXISTS ONLY public.custom_field_answers DROP CONSTRAINT IF EXISTS fk_rails_56fa027c1d;
ALTER TABLE IF EXISTS ONLY public.idea_exposures DROP CONSTRAINT IF EXISTS fk_rails_55d2ba0ca8;
ALTER TABLE IF EXISTS ONLY public.input_review_items DROP CONSTRAINT IF EXISTS fk_rails_54fbdc8796;
ALTER TABLE IF EXISTS ONLY public.notifications DROP CONSTRAINT IF EXISTS fk_rails_5471f55cd6;
ALTER TABLE IF EXISTS ONLY public.identities DROP CONSTRAINT IF EXISTS fk_rails_5373344100;
ALTER TABLE IF EXISTS ONLY public.permissions_custom_fields DROP CONSTRAINT IF EXISTS fk_rails_50335fc43f;
ALTER TABLE IF EXISTS ONLY public.analytics_dimension_projects_fact_visits DROP CONSTRAINT IF EXISTS fk_rails_4ecebb6e8a;
ALTER TABLE IF EXISTS ONLY public.notifications DROP CONSTRAINT IF EXISTS fk_rails_4aea6afa11;
ALTER TABLE IF EXISTS ONLY public.form_logic_conditions DROP CONSTRAINT IF EXISTS fk_rails_48503e53ed;
ALTER TABLE IF EXISTS ONLY public.notifications DROP CONSTRAINT IF EXISTS fk_rails_47abdd0847;
ALTER TABLE IF EXISTS ONLY public.notifications DROP CONSTRAINT IF EXISTS fk_rails_46dd2ccfd1;
ALTER TABLE IF EXISTS ONLY public.email_campaigns_examples DROP CONSTRAINT IF EXISTS fk_rails_465d6356b2;
ALTER TABLE IF EXISTS ONLY public.ideas DROP CONSTRAINT IF EXISTS fk_rails_42830e8048;
ALTER TABLE IF EXISTS ONLY public.followers DROP CONSTRAINT IF EXISTS fk_rails_3d258d3942;
ALTER TABLE IF EXISTS ONLY public.analysis_analyses DROP CONSTRAINT IF EXISTS fk_rails_3c57357702;
ALTER TABLE IF EXISTS ONLY public.ai_assistant_messages DROP CONSTRAINT IF EXISTS fk_rails_3a3c7671fe;
ALTER TABLE IF EXISTS ONLY public.baskets_ideas DROP CONSTRAINT IF EXISTS fk_rails_39a1b51358;
ALTER TABLE IF EXISTS ONLY public.custom_field_option_images DROP CONSTRAINT IF EXISTS fk_rails_3814d72daa;
ALTER TABLE IF EXISTS ONLY public.analysis_comments_summaries DROP CONSTRAINT IF EXISTS fk_rails_37becdebb0;
ALTER TABLE IF EXISTS ONLY public.files DROP CONSTRAINT IF EXISTS fk_rails_34e9f7c7ef;
ALTER TABLE IF EXISTS ONLY public.export_result_files DROP CONSTRAINT IF EXISTS fk_rails_348350e0ea;
ALTER TABLE IF EXISTS ONLY public.nav_bar_items DROP CONSTRAINT IF EXISTS fk_rails_34143a680f;
ALTER TABLE IF EXISTS ONLY public.volunteering_volunteers DROP CONSTRAINT IF EXISTS fk_rails_33a154a9ba;
ALTER TABLE IF EXISTS ONLY public.webhooks_deliveries DROP CONSTRAINT IF EXISTS fk_rails_333f76f79b;
ALTER TABLE IF EXISTS ONLY public.oauth_access_grants DROP CONSTRAINT IF EXISTS fk_rails_330c32d8d9;
ALTER TABLE IF EXISTS ONLY public.admin_publications DROP CONSTRAINT IF EXISTS fk_rails_2de8e52eff;
ALTER TABLE IF EXISTS ONLY public.report_builder_reports DROP CONSTRAINT IF EXISTS fk_rails_2db74936ca;
ALTER TABLE IF EXISTS ONLY public.analysis_auto_tag_runs DROP CONSTRAINT IF EXISTS fk_rails_2d452eb6d8;
ALTER TABLE IF EXISTS ONLY public.cosponsorships DROP CONSTRAINT IF EXISTS fk_rails_2d026b99a2;
ALTER TABLE IF EXISTS ONLY public.phases DROP CONSTRAINT IF EXISTS fk_rails_2c74f68dd3;
ALTER TABLE IF EXISTS ONLY public.analysis_analyses DROP CONSTRAINT IF EXISTS fk_rails_2a92a64a56;
ALTER TABLE IF EXISTS ONLY public.analysis_chats DROP CONSTRAINT IF EXISTS fk_rails_2a8f407567;
ALTER TABLE IF EXISTS ONLY public.events_attendances DROP CONSTRAINT IF EXISTS fk_rails_29ccdf5b04;
ALTER TABLE IF EXISTS ONLY public.form_logic_condition_options DROP CONSTRAINT IF EXISTS fk_rails_26b6f94abb;
ALTER TABLE IF EXISTS ONLY public.areas_static_pages DROP CONSTRAINT IF EXISTS fk_rails_231f268568;
ALTER TABLE IF EXISTS ONLY public.idea_import_files DROP CONSTRAINT IF EXISTS fk_rails_229b6de93f;
ALTER TABLE IF EXISTS ONLY public.project_images DROP CONSTRAINT IF EXISTS fk_rails_2119c24213;
ALTER TABLE IF EXISTS ONLY public.areas_static_pages DROP CONSTRAINT IF EXISTS fk_rails_1fc601f42c;
ALTER TABLE IF EXISTS ONLY public.input_topics DROP CONSTRAINT IF EXISTS fk_rails_1843964cdc;
ALTER TABLE IF EXISTS ONLY public.analysis_moved_taggings DROP CONSTRAINT IF EXISTS fk_rails_18025af8e7;
ALTER TABLE IF EXISTS ONLY public.analysis_analyses DROP CONSTRAINT IF EXISTS fk_rails_16b3d1e637;
ALTER TABLE IF EXISTS ONLY public.spam_reports DROP CONSTRAINT IF EXISTS fk_rails_121f3a2011;
ALTER TABLE IF EXISTS ONLY public.notifications DROP CONSTRAINT IF EXISTS fk_rails_111fe5fcc3;
ALTER TABLE IF EXISTS ONLY public.ideas DROP CONSTRAINT IF EXISTS fk_rails_0e5b472696;
ALTER TABLE IF EXISTS ONLY public.invites DROP CONSTRAINT IF EXISTS fk_rails_0b6ac3e1da;
ALTER TABLE IF EXISTS ONLY public.project_files DROP CONSTRAINT IF EXISTS fk_rails_092f3b7f98;
ALTER TABLE IF EXISTS ONLY public.invites DROP CONSTRAINT IF EXISTS fk_rails_06b2d7a3a8;
ALTER TABLE IF EXISTS ONLY public.analysis_auto_tag_runs DROP CONSTRAINT IF EXISTS fk_rails_062847ae39;
ALTER TABLE IF EXISTS ONLY public.internal_comments DROP CONSTRAINT IF EXISTS fk_rails_04be8cf6ba;
ALTER TABLE IF EXISTS ONLY public.events DROP CONSTRAINT IF EXISTS fk_rails_0434b48643;
ALTER TABLE IF EXISTS ONLY public.form_logic_conditions DROP CONSTRAINT IF EXISTS fk_rails_033474890c;
ALTER TABLE IF EXISTS ONLY public.claim_tokens DROP CONSTRAINT IF EXISTS fk_rails_0176970569;
ALTER TABLE IF EXISTS ONLY public.ai_assistant_runs DROP CONSTRAINT IF EXISTS fk_rails_0106f3c346;
ALTER TABLE IF EXISTS ONLY public.analytics_dimension_locales_fact_visits DROP CONSTRAINT IF EXISTS fk_rails_00698f2e02;
DROP TRIGGER IF EXISTS que_state_notify ON public.que_jobs;
DROP TRIGGER IF EXISTS que_job_notify ON public.que_jobs;
DROP INDEX IF EXISTS public.users_unique_lower_email_idx;
DROP INDEX IF EXISTS public.spam_reportable_index;
DROP INDEX IF EXISTS public.report_builder_published_data_units_report_id_idx;
DROP INDEX IF EXISTS public.que_poll_idx;
DROP INDEX IF EXISTS public.que_jobs_kwargs_gin_idx;
DROP INDEX IF EXISTS public.que_jobs_data_gin_idx;
DROP INDEX IF EXISTS public.que_jobs_args_gin_idx;
DROP INDEX IF EXISTS public.moderation_statuses_moderatable;
DROP INDEX IF EXISTS public.machine_translations_translatable;
DROP INDEX IF EXISTS public.machine_translations_lookup;
DROP INDEX IF EXISTS public.index_wise_voice_flags_on_flaggable;
DROP INDEX IF EXISTS public.index_webhooks_subscriptions_on_project_id;
DROP INDEX IF EXISTS public.index_webhooks_subscriptions_on_events;
DROP INDEX IF EXISTS public.index_webhooks_subscriptions_on_enabled;
DROP INDEX IF EXISTS public.index_webhooks_deliveries_on_webhooks_subscription_id;
DROP INDEX IF EXISTS public.index_webhooks_deliveries_on_status_and_created_at;
DROP INDEX IF EXISTS public.index_webhooks_deliveries_on_created_at;
DROP INDEX IF EXISTS public.index_webhooks_deliveries_on_activity_id;
DROP INDEX IF EXISTS public.index_volunteering_volunteers_on_user_id;
DROP INDEX IF EXISTS public.index_volunteering_volunteers_on_cause_id_and_user_id;
DROP INDEX IF EXISTS public.index_volunteering_causes_on_phase_id;
DROP INDEX IF EXISTS public.index_volunteering_causes_on_ordering;
DROP INDEX IF EXISTS public.index_verification_verifications_on_user_id;
DROP INDEX IF EXISTS public.index_verification_verifications_on_hashed_uid;
DROP INDEX IF EXISTS public.index_users_on_unique_code;
DROP INDEX IF EXISTS public.index_users_on_token_expiry_key;
DROP INDEX IF EXISTS public.index_users_on_slug;
DROP INDEX IF EXISTS public.index_users_on_roles;
DROP INDEX IF EXISTS public.index_users_on_registration_completed_at;
DROP INDEX IF EXISTS public.index_users_on_phone;
DROP INDEX IF EXISTS public.index_users_on_email_bounced_at;
DROP INDEX IF EXISTS public.index_users_on_email;
DROP INDEX IF EXISTS public.index_ucf_representativeness_ref_distributions_on_custom_field;
DROP INDEX IF EXISTS public.index_tenants_on_host;
DROP INDEX IF EXISTS public.index_tenants_on_deleted_at;
DROP INDEX IF EXISTS public.index_tenants_on_creation_finalized_at;
DROP INDEX IF EXISTS public.index_surveys_responses_on_user_id;
DROP INDEX IF EXISTS public.index_surveys_responses_on_phase_id;
DROP INDEX IF EXISTS public.index_static_pages_spaces_on_static_page_id_and_space_id;
DROP INDEX IF EXISTS public.index_static_pages_spaces_on_static_page_id;
DROP INDEX IF EXISTS public.index_static_pages_spaces_on_space_id;
DROP INDEX IF EXISTS public.index_static_pages_on_slug;
DROP INDEX IF EXISTS public.index_static_pages_on_project_id;
DROP INDEX IF EXISTS public.index_static_pages_on_code;
DROP INDEX IF EXISTS public.index_static_pages_global_topics_on_static_page_id;
DROP INDEX IF EXISTS public.index_static_pages_global_topics_on_global_topic_id;
DROP INDEX IF EXISTS public.index_static_page_files_on_static_page_id;
DROP INDEX IF EXISTS public.index_static_page_files_on_migrated_file_id;
DROP INDEX IF EXISTS public.index_spam_reports_on_user_id;
DROP INDEX IF EXISTS public.index_spam_reports_on_reported_at;
DROP INDEX IF EXISTS public.index_sms_deliveries_on_user_id;
DROP INDEX IF EXISTS public.index_sms_deliveries_on_status;
DROP INDEX IF EXISTS public.index_sms_deliveries_on_campaign_id;
DROP INDEX IF EXISTS public.index_report_builder_reports_on_project_id;
DROP INDEX IF EXISTS public.index_report_builder_reports_on_phase_id;
DROP INDEX IF EXISTS public.index_report_builder_reports_on_owner_id;
DROP INDEX IF EXISTS public.index_report_builder_reports_on_name_tsvector;
DROP INDEX IF EXISTS public.index_report_builder_reports_on_name;
DROP INDEX IF EXISTS public.index_reactions_on_user_id;
DROP INDEX IF EXISTS public.index_reactions_on_reactable_type_and_reactable_id_and_user_id;
DROP INDEX IF EXISTS public.index_reactions_on_reactable_type_and_reactable_id;
DROP INDEX IF EXISTS public.index_query_snapshots_on_layout_id_and_query_hash;
DROP INDEX IF EXISTS public.index_pulse_checks_on_user_id;
DROP INDEX IF EXISTS public.index_pulse_checks_on_key_and_subject;
DROP INDEX IF EXISTS public.index_projects_on_space_id;
DROP INDEX IF EXISTS public.index_projects_on_slug;
DROP INDEX IF EXISTS public.index_projects_global_topics_on_project_id;
DROP INDEX IF EXISTS public.index_projects_global_topics_on_global_topic_id;
DROP INDEX IF EXISTS public.index_project_reviews_on_reviewer_id;
DROP INDEX IF EXISTS public.index_project_reviews_on_requester_id;
DROP INDEX IF EXISTS public.index_project_reviews_on_project_id;
DROP INDEX IF EXISTS public.index_project_imports_on_project_id;
DROP INDEX IF EXISTS public.index_project_imports_on_import_user_id;
DROP INDEX IF EXISTS public.index_project_images_on_project_id;
DROP INDEX IF EXISTS public.index_project_folders_images_on_project_folder_id;
DROP INDEX IF EXISTS public.index_project_folders_folders_on_space_id;
DROP INDEX IF EXISTS public.index_project_folders_folders_on_slug;
DROP INDEX IF EXISTS public.index_project_folders_files_on_project_folder_id;
DROP INDEX IF EXISTS public.index_project_folders_files_on_migrated_file_id;
DROP INDEX IF EXISTS public.index_project_files_on_project_id;
DROP INDEX IF EXISTS public.index_project_files_on_migrated_file_id;
DROP INDEX IF EXISTS public.index_polls_responses_on_user_id;
DROP INDEX IF EXISTS public.index_polls_responses_on_phase_id;
DROP INDEX IF EXISTS public.index_polls_response_options_on_response_id;
DROP INDEX IF EXISTS public.index_polls_response_options_on_option_id;
DROP INDEX IF EXISTS public.index_polls_questions_on_phase_id;
DROP INDEX IF EXISTS public.index_polls_options_on_question_id;
DROP INDEX IF EXISTS public.index_phases_on_start_at_and_end_at;
DROP INDEX IF EXISTS public.index_phases_on_project_id;
DROP INDEX IF EXISTS public.index_phases_on_manual_voters_last_updated_by_id;
DROP INDEX IF EXISTS public.index_phase_files_on_phase_id;
DROP INDEX IF EXISTS public.index_phase_files_on_migrated_file_id;
DROP INDEX IF EXISTS public.index_permissions_on_permission_scope_id;
DROP INDEX IF EXISTS public.index_permissions_on_action;
DROP INDEX IF EXISTS public.index_permissions_custom_fields_on_permission_id;
DROP INDEX IF EXISTS public.index_permissions_custom_fields_on_custom_field_id;
DROP INDEX IF EXISTS public.index_permission_field;
DROP INDEX IF EXISTS public.index_participation_locations_on_trackable;
DROP INDEX IF EXISTS public.index_onboarding_campaign_dismissals_on_user_id;
DROP INDEX IF EXISTS public.index_official_feedbacks_on_user_id;
DROP INDEX IF EXISTS public.index_official_feedbacks_on_idea_id;
DROP INDEX IF EXISTS public.index_oauth_applications_on_uid;
DROP INDEX IF EXISTS public.index_oauth_applications_on_owner_id_and_owner_type;
DROP INDEX IF EXISTS public.index_oauth_access_tokens_on_token;
DROP INDEX IF EXISTS public.index_oauth_access_tokens_on_resource_owner_id;
DROP INDEX IF EXISTS public.index_oauth_access_tokens_on_refresh_token;
DROP INDEX IF EXISTS public.index_oauth_access_tokens_on_application_id;
DROP INDEX IF EXISTS public.index_oauth_access_grants_on_token;
DROP INDEX IF EXISTS public.index_oauth_access_grants_on_resource_owner_id;
DROP INDEX IF EXISTS public.index_oauth_access_grants_on_application_id;
DROP INDEX IF EXISTS public.index_notifications_on_spam_report_id;
DROP INDEX IF EXISTS public.index_notifications_on_space_id;
DROP INDEX IF EXISTS public.index_notifications_on_report_id;
DROP INDEX IF EXISTS public.index_notifications_on_recipient_id_and_read_at;
DROP INDEX IF EXISTS public.index_notifications_on_recipient_id;
DROP INDEX IF EXISTS public.index_notifications_on_project_review_id;
DROP INDEX IF EXISTS public.index_notifications_on_phase_id;
DROP INDEX IF EXISTS public.index_notifications_on_official_feedback_id;
DROP INDEX IF EXISTS public.index_notifications_on_invite_id;
DROP INDEX IF EXISTS public.index_notifications_on_internal_comment_id;
DROP INDEX IF EXISTS public.index_notifications_on_initiating_user_id;
DROP INDEX IF EXISTS public.index_notifications_on_inappropriate_content_flag_id;
DROP INDEX IF EXISTS public.index_notifications_on_idea_status_id;
DROP INDEX IF EXISTS public.index_notifications_on_created_at;
DROP INDEX IF EXISTS public.index_notifications_on_cosponsorship_id;
DROP INDEX IF EXISTS public.index_notifications_on_basket_id;
DROP INDEX IF EXISTS public.index_nav_bar_items_on_static_page_id;
DROP INDEX IF EXISTS public.index_nav_bar_items_on_project_id;
DROP INDEX IF EXISTS public.index_nav_bar_items_on_project_folder_id;
DROP INDEX IF EXISTS public.index_nav_bar_items_on_parent_id;
DROP INDEX IF EXISTS public.index_nav_bar_items_on_ordering;
DROP INDEX IF EXISTS public.index_nav_bar_items_on_code;
DROP INDEX IF EXISTS public.index_memberships_on_user_id;
DROP INDEX IF EXISTS public.index_memberships_on_group_id_and_user_id;
DROP INDEX IF EXISTS public.index_memberships_on_group_id;
DROP INDEX IF EXISTS public.index_maps_map_configs_on_mappable_id;
DROP INDEX IF EXISTS public.index_maps_map_configs_on_mappable;
DROP INDEX IF EXISTS public.index_maps_layers_on_map_config_id;
DROP INDEX IF EXISTS public.index_jobs_trackers_on_root_job_type;
DROP INDEX IF EXISTS public.index_jobs_trackers_on_root_job_id;
DROP INDEX IF EXISTS public.index_jobs_trackers_on_project_id;
DROP INDEX IF EXISTS public.index_jobs_trackers_on_owner_id;
DROP INDEX IF EXISTS public.index_jobs_trackers_on_context;
DROP INDEX IF EXISTS public.index_jobs_trackers_on_completed_at;
DROP INDEX IF EXISTS public.index_invites_on_token;
DROP INDEX IF EXISTS public.index_invites_on_inviter_id;
DROP INDEX IF EXISTS public.index_invites_on_invitee_id;
DROP INDEX IF EXISTS public.index_invites_imports_on_importer_id;
DROP INDEX IF EXISTS public.index_internal_comments_on_rgt;
DROP INDEX IF EXISTS public.index_internal_comments_on_parent_id;
DROP INDEX IF EXISTS public.index_internal_comments_on_lft;
DROP INDEX IF EXISTS public.index_internal_comments_on_idea_id;
DROP INDEX IF EXISTS public.index_internal_comments_on_created_at;
DROP INDEX IF EXISTS public.index_internal_comments_on_author_id;
DROP INDEX IF EXISTS public.index_input_topics_on_rgt;
DROP INDEX IF EXISTS public.index_input_topics_on_project_id;
DROP INDEX IF EXISTS public.index_input_topics_on_parent_id;
DROP INDEX IF EXISTS public.index_input_review_items_on_phase_id;
DROP INDEX IF EXISTS public.index_impact_tracking_sessions_on_user_id;
DROP INDEX IF EXISTS public.index_impact_tracking_sessions_on_monthly_user_hash;
DROP INDEX IF EXISTS public.index_impact_tracking_sessions_on_highest_role;
DROP INDEX IF EXISTS public.index_impact_tracking_pageviews_on_session_id;
DROP INDEX IF EXISTS public.index_impact_tracking_pageviews_on_project_id;
DROP INDEX IF EXISTS public.index_impact_tracking_pageviews_on_created_at;
DROP INDEX IF EXISTS public.index_identities_on_user_id;
DROP INDEX IF EXISTS public.index_ideas_search;
DROP INDEX IF EXISTS public.index_ideas_phases_on_phase_id;
DROP INDEX IF EXISTS public.index_ideas_phases_on_idea_id_and_phase_id;
DROP INDEX IF EXISTS public.index_ideas_phases_on_idea_id;
DROP INDEX IF EXISTS public.index_ideas_on_title_multiloc;
DROP INDEX IF EXISTS public.index_ideas_on_slug;
DROP INDEX IF EXISTS public.index_ideas_on_project_id;
DROP INDEX IF EXISTS public.index_ideas_on_manual_votes_last_updated_by_id;
DROP INDEX IF EXISTS public.index_ideas_on_location_point;
DROP INDEX IF EXISTS public.index_ideas_on_idea_status_id;
DROP INDEX IF EXISTS public.index_ideas_on_deleted_by_id;
DROP INDEX IF EXISTS public.index_ideas_on_creation_phase_id;
DROP INDEX IF EXISTS public.index_ideas_on_body_multiloc;
DROP INDEX IF EXISTS public.index_ideas_on_author_id;
DROP INDEX IF EXISTS public.index_ideas_on_author_hash;
DROP INDEX IF EXISTS public.index_ideas_input_topics_on_input_topic_id;
DROP INDEX IF EXISTS public.index_ideas_input_topics_on_idea_id_and_input_topic_id;
DROP INDEX IF EXISTS public.index_ideas_input_topics_on_idea_id;
DROP INDEX IF EXISTS public.index_idea_spam_checks_on_text_digest;
DROP INDEX IF EXISTS public.index_idea_spam_checks_on_idea_id;
DROP INDEX IF EXISTS public.index_idea_relations_on_related_idea_id;
DROP INDEX IF EXISTS public.index_idea_relations_on_idea_id_and_related_idea_id;
DROP INDEX IF EXISTS public.index_idea_relations_on_idea_id;
DROP INDEX IF EXISTS public.index_idea_imports_on_import_user_id;
DROP INDEX IF EXISTS public.index_idea_imports_on_idea_id;
DROP INDEX IF EXISTS public.index_idea_imports_on_file_id;
DROP INDEX IF EXISTS public.index_idea_import_files_on_project_id;
DROP INDEX IF EXISTS public.index_idea_import_files_on_parent_id;
DROP INDEX IF EXISTS public.index_idea_images_on_idea_id;
DROP INDEX IF EXISTS public.index_idea_files_on_migrated_file_id;
DROP INDEX IF EXISTS public.index_idea_files_on_idea_id;
DROP INDEX IF EXISTS public.index_idea_exposures_on_visitor_hash;
DROP INDEX IF EXISTS public.index_idea_exposures_on_user_id;
DROP INDEX IF EXISTS public.index_idea_exposures_on_phase_id;
DROP INDEX IF EXISTS public.index_idea_exposures_on_idea_id;
DROP INDEX IF EXISTS public.index_idea_answer_edits_on_user_id;
DROP INDEX IF EXISTS public.index_idea_answer_edits_on_idea_id;
DROP INDEX IF EXISTS public.index_id_id_card_lookup_id_cards_on_hashed_card_id;
DROP INDEX IF EXISTS public.index_groups_projects_on_project_id;
DROP INDEX IF EXISTS public.index_groups_projects_on_group_id_and_project_id;
DROP INDEX IF EXISTS public.index_groups_projects_on_group_id;
DROP INDEX IF EXISTS public.index_groups_permissions_on_permission_id;
DROP INDEX IF EXISTS public.index_groups_permissions_on_group_id;
DROP INDEX IF EXISTS public.index_groups_on_slug;
DROP INDEX IF EXISTS public.index_global_topics_on_include_in_onboarding;
DROP INDEX IF EXISTS public.index_form_logic_rules_on_target_page_id;
DROP INDEX IF EXISTS public.index_form_logic_rules_on_page_id_and_position;
DROP INDEX IF EXISTS public.index_form_logic_rules_on_form_id;
DROP INDEX IF EXISTS public.index_form_logic_rules_on_field_id_and_action_and_position;
DROP INDEX IF EXISTS public.index_form_logic_conditions_on_source_field_id;
DROP INDEX IF EXISTS public.index_form_logic_conditions_on_rule_id_and_position;
DROP INDEX IF EXISTS public.index_form_logic_conditions_on_rule_id;
DROP INDEX IF EXISTS public.index_form_logic_condition_options_on_option_id;
DROP INDEX IF EXISTS public.index_followers_on_user_id;
DROP INDEX IF EXISTS public.index_followers_on_followable_id_and_followable_type;
DROP INDEX IF EXISTS public.index_followers_on_followable;
DROP INDEX IF EXISTS public.index_followers_followable_type_id_user_id;
DROP INDEX IF EXISTS public.index_files_transcripts_on_status;
DROP INDEX IF EXISTS public.index_files_transcripts_on_file_id;
DROP INDEX IF EXISTS public.index_files_projects_on_project_id;
DROP INDEX IF EXISTS public.index_files_projects_on_file_id_and_project_id;
DROP INDEX IF EXISTS public.index_files_projects_on_file_id;
DROP INDEX IF EXISTS public.index_files_previews_on_file_id;
DROP INDEX IF EXISTS public.index_files_on_uploader_id;
DROP INDEX IF EXISTS public.index_files_on_tsvector;
DROP INDEX IF EXISTS public.index_files_on_size;
DROP INDEX IF EXISTS public.index_files_on_name_gin_trgm;
DROP INDEX IF EXISTS public.index_files_on_mime_type;
DROP INDEX IF EXISTS public.index_files_on_description_multiloc_text_gin_trgm_ops;
DROP INDEX IF EXISTS public.index_files_on_category;
DROP INDEX IF EXISTS public.index_file_attachments_on_file_id;
DROP INDEX IF EXISTS public.index_file_attachments_on_file_and_attachable;
DROP INDEX IF EXISTS public.index_file_attachments_on_attachable;
DROP INDEX IF EXISTS public.index_export_result_files_on_jobs_tracker_id;
DROP INDEX IF EXISTS public.index_export_result_files_on_expires_at;
DROP INDEX IF EXISTS public.index_events_on_project_id;
DROP INDEX IF EXISTS public.index_events_on_maximum_attendees;
DROP INDEX IF EXISTS public.index_events_on_location_point;
DROP INDEX IF EXISTS public.index_events_attendances_on_updated_at;
DROP INDEX IF EXISTS public.index_events_attendances_on_event_id;
DROP INDEX IF EXISTS public.index_events_attendances_on_created_at;
DROP INDEX IF EXISTS public.index_events_attendances_on_attendee_id_and_event_id;
DROP INDEX IF EXISTS public.index_events_attendances_on_attendee_id;
DROP INDEX IF EXISTS public.index_event_images_on_event_id;
DROP INDEX IF EXISTS public.index_event_files_on_migrated_file_id;
DROP INDEX IF EXISTS public.index_event_files_on_event_id;
DROP INDEX IF EXISTS public.index_embeddings_similarities_on_embedding;
DROP INDEX IF EXISTS public.index_embeddings_similarities_on_embedded_attributes;
DROP INDEX IF EXISTS public.index_embeddings_similarities_on_embeddable;
DROP INDEX IF EXISTS public.index_email_campaigns_unsubscription_tokens_on_user_id;
DROP INDEX IF EXISTS public.index_email_campaigns_unsubscription_tokens_on_token;
DROP INDEX IF EXISTS public.index_email_campaigns_examples_on_recipient_id;
DROP INDEX IF EXISTS public.index_email_campaigns_examples_on_campaign_id;
DROP INDEX IF EXISTS public.index_email_campaigns_deliveries_on_user_id;
DROP INDEX IF EXISTS public.index_email_campaigns_deliveries_on_sent_at;
DROP INDEX IF EXISTS public.index_email_campaigns_deliveries_on_campaign_id_and_user_id;
DROP INDEX IF EXISTS public.index_email_campaigns_deliveries_on_campaign_id;
DROP INDEX IF EXISTS public.index_email_campaigns_consents_on_user_id;
DROP INDEX IF EXISTS public.index_email_campaigns_consents_on_campaign_type_and_user_id;
DROP INDEX IF EXISTS public.index_email_campaigns_campaigns_on_type;
DROP INDEX IF EXISTS public.index_email_campaigns_campaigns_on_context_id;
DROP INDEX IF EXISTS public.index_email_campaigns_campaigns_on_author_id;
DROP INDEX IF EXISTS public.index_email_campaigns_campaigns_groups_on_group_id;
DROP INDEX IF EXISTS public.index_email_campaigns_campaigns_groups_on_campaign_id;
DROP INDEX IF EXISTS public.index_email_campaigns_campaign_email_commands_on_recipient_id;
DROP INDEX IF EXISTS public.index_email_bans_on_normalized_email_hash;
DROP INDEX IF EXISTS public.index_email_bans_on_banned_by_id;
DROP INDEX IF EXISTS public.index_dismissals_on_campaign_name_and_user_id;
DROP INDEX IF EXISTS public.index_default_input_topics_on_rgt;
DROP INDEX IF EXISTS public.index_default_input_topics_on_parent_id;
DROP INDEX IF EXISTS public.index_custom_forms_on_participation_context;
DROP INDEX IF EXISTS public.index_custom_fields_on_resource_type_and_resource_id;
DROP INDEX IF EXISTS public.index_custom_fields_on_ordering;
DROP INDEX IF EXISTS public.index_custom_field_options_on_custom_field_id_and_key;
DROP INDEX IF EXISTS public.index_custom_field_options_on_custom_field_id;
DROP INDEX IF EXISTS public.index_custom_field_option_images_on_custom_field_option_id;
DROP INDEX IF EXISTS public.index_custom_field_matrix_statements_on_key;
DROP INDEX IF EXISTS public.index_custom_field_matrix_statements_on_custom_field_id;
DROP INDEX IF EXISTS public.index_custom_field_bins_on_custom_field_option_id;
DROP INDEX IF EXISTS public.index_custom_field_bins_on_custom_field_id;
DROP INDEX IF EXISTS public.index_custom_field_answers_on_key_and_answerable_type;
DROP INDEX IF EXISTS public.index_custom_field_answers_on_custom_field_id;
DROP INDEX IF EXISTS public.index_custom_field_answers_on_answerable_and_key;
DROP INDEX IF EXISTS public.index_custom_block_versions_on_custom_block_id_and_number;
DROP INDEX IF EXISTS public.index_cosponsorships_on_user_id;
DROP INDEX IF EXISTS public.index_cosponsorships_on_idea_id;
DROP INDEX IF EXISTS public.index_content_builder_layouts_content_buidable_type_id_code;
DROP INDEX IF EXISTS public.index_content_builder_custom_blocks_on_created_by_id;
DROP INDEX IF EXISTS public.index_content_builder_custom_block_versions_on_custom_block_id;
DROP INDEX IF EXISTS public.index_confirmations_on_user_id_and_type;
DROP INDEX IF EXISTS public.index_confirmations_on_user_id;
DROP INDEX IF EXISTS public.index_common_passwords_on_password;
DROP INDEX IF EXISTS public.index_comments_on_rgt;
DROP INDEX IF EXISTS public.index_comments_on_parent_id;
DROP INDEX IF EXISTS public.index_comments_on_lft;
DROP INDEX IF EXISTS public.index_comments_on_idea_id;
DROP INDEX IF EXISTS public.index_comments_on_created_at;
DROP INDEX IF EXISTS public.index_comments_on_author_id;
DROP INDEX IF EXISTS public.index_claim_tokens_on_token;
DROP INDEX IF EXISTS public.index_claim_tokens_on_pending_claimer_id;
DROP INDEX IF EXISTS public.index_claim_tokens_on_item_type_and_item_id;
DROP INDEX IF EXISTS public.index_claim_tokens_on_expires_at;
DROP INDEX IF EXISTS public.index_campaigns_groups;
DROP INDEX IF EXISTS public.index_baskets_on_user_id_and_phase_id_unique;
DROP INDEX IF EXISTS public.index_baskets_on_user_id;
DROP INDEX IF EXISTS public.index_baskets_on_submitted_at;
DROP INDEX IF EXISTS public.index_baskets_on_phase_id;
DROP INDEX IF EXISTS public.index_baskets_ideas_on_idea_id;
DROP INDEX IF EXISTS public.index_baskets_ideas_on_basket_id_and_idea_id;
DROP INDEX IF EXISTS public.index_authoring_assistance_responses_on_idea_id;
DROP INDEX IF EXISTS public.index_areas_static_pages_on_static_page_id;
DROP INDEX IF EXISTS public.index_areas_static_pages_on_area_id;
DROP INDEX IF EXISTS public.index_areas_projects_on_project_id_and_area_id;
DROP INDEX IF EXISTS public.index_areas_projects_on_project_id;
DROP INDEX IF EXISTS public.index_areas_projects_on_area_id;
DROP INDEX IF EXISTS public.index_areas_on_ordering_unique;
DROP INDEX IF EXISTS public.index_areas_on_include_in_onboarding;
DROP INDEX IF EXISTS public.index_areas_on_custom_field_option_id;
DROP INDEX IF EXISTS public.index_analytics_dimension_types_on_name_and_parent;
DROP INDEX IF EXISTS public.index_analytics_dimension_locales_on_name;
DROP INDEX IF EXISTS public.index_analysis_tags_on_analysis_id_and_name;
DROP INDEX IF EXISTS public.index_analysis_tags_on_analysis_id;
DROP INDEX IF EXISTS public.index_analysis_taggings_on_tag_id_and_input_id;
DROP INDEX IF EXISTS public.index_analysis_taggings_on_tag_id;
DROP INDEX IF EXISTS public.index_analysis_taggings_on_input_id;
DROP INDEX IF EXISTS public.index_analysis_summaries_on_background_task_id;
DROP INDEX IF EXISTS public.index_analysis_questions_on_chat_id;
DROP INDEX IF EXISTS public.index_analysis_questions_on_background_task_id;
DROP INDEX IF EXISTS public.index_analysis_moved_taggings_on_tag_id;
DROP INDEX IF EXISTS public.index_analysis_moved_taggings_on_ideas_input_topic_id;
DROP INDEX IF EXISTS public.index_analysis_moved_taggings_on_custom_field_id;
DROP INDEX IF EXISTS public.index_analysis_moved_taggings_on_analysis_id;
DROP INDEX IF EXISTS public.index_analysis_insights_on_insightable;
DROP INDEX IF EXISTS public.index_analysis_insights_on_analysis_id;
DROP INDEX IF EXISTS public.index_analysis_heatmap_cells_uniqueness;
DROP INDEX IF EXISTS public.index_analysis_heatmap_cells_on_row;
DROP INDEX IF EXISTS public.index_analysis_heatmap_cells_on_column;
DROP INDEX IF EXISTS public.index_analysis_heatmap_cells_on_analysis_id;
DROP INDEX IF EXISTS public.index_analysis_comments_summaries_on_idea_id;
DROP INDEX IF EXISTS public.index_analysis_comments_summaries_on_background_task_id;
DROP INDEX IF EXISTS public.index_analysis_chats_on_user_id;
DROP INDEX IF EXISTS public.index_analysis_chats_on_phase_id;
DROP INDEX IF EXISTS public.index_analysis_background_tasks_on_analysis_id;
DROP INDEX IF EXISTS public.index_analysis_auto_tag_runs_on_user_id;
DROP INDEX IF EXISTS public.index_analysis_auto_tag_runs_on_phase_id;
DROP INDEX IF EXISTS public.index_analysis_auto_tag_runs_on_background_task_id;
DROP INDEX IF EXISTS public.index_analysis_analyses_on_project_id;
DROP INDEX IF EXISTS public.index_analysis_analyses_on_phase_id;
DROP INDEX IF EXISTS public.index_analysis_analyses_on_main_custom_field_id;
DROP INDEX IF EXISTS public.index_analysis_analyses_custom_fields;
DROP INDEX IF EXISTS public.index_analysis_additional_custom_fields_on_custom_field_id;
DROP INDEX IF EXISTS public.index_analysis_additional_custom_fields_on_analysis_id;
DROP INDEX IF EXISTS public.index_ai_assistant_tool_calls_on_message_id;
DROP INDEX IF EXISTS public.index_ai_assistant_tool_calls_on_decided_by_id;
DROP INDEX IF EXISTS public.index_ai_assistant_runs_on_conversation_id;
DROP INDEX IF EXISTS public.index_ai_assistant_messages_on_run_id;
DROP INDEX IF EXISTS public.index_ai_assistant_messages_on_conversation_id_and_position;
DROP INDEX IF EXISTS public.index_ai_assistant_messages_on_author_id;
DROP INDEX IF EXISTS public.index_ai_assistant_conversations_shared_on_subject;
DROP INDEX IF EXISTS public.index_ai_assistant_conversations_on_user_id;
DROP INDEX IF EXISTS public.index_ai_assistant_conversations_on_subject;
DROP INDEX IF EXISTS public.index_admin_publications_on_scheduled_transition;
DROP INDEX IF EXISTS public.index_admin_publications_on_scheduled_by_id;
DROP INDEX IF EXISTS public.index_admin_publications_on_rgt;
DROP INDEX IF EXISTS public.index_admin_publications_on_publication_type_and_publication_id;
DROP INDEX IF EXISTS public.index_admin_publications_on_publication_status;
DROP INDEX IF EXISTS public.index_admin_publications_on_parent_id;
DROP INDEX IF EXISTS public.index_admin_publications_on_ordering;
DROP INDEX IF EXISTS public.index_admin_publications_on_lft;
DROP INDEX IF EXISTS public.index_admin_publications_on_depth;
DROP INDEX IF EXISTS public.index_activities_on_user_id;
DROP INDEX IF EXISTS public.index_activities_on_project_id;
DROP INDEX IF EXISTS public.index_activities_on_item_type_and_item_id;
DROP INDEX IF EXISTS public.index_activities_on_item_type_and_action;
DROP INDEX IF EXISTS public.index_activities_on_action;
DROP INDEX IF EXISTS public.index_activities_on_acted_at;
DROP INDEX IF EXISTS public.inappropriate_content_flags_flaggable;
DROP INDEX IF EXISTS public.idx_on_webhooks_subscription_id_status_c35145e2df;
DROP INDEX IF EXISTS public.idx_on_context_type_context_id_root_job_type_d5d424e7c3;
DROP INDEX IF EXISTS public.idx_on_condition_id_option_id_cebbae9bc8;
DROP INDEX IF EXISTS public.i_v_user;
DROP INDEX IF EXISTS public.i_v_timestamp;
DROP INDEX IF EXISTS public.i_v_referrer_type;
DROP INDEX IF EXISTS public.i_v_matomo_visit;
DROP INDEX IF EXISTS public.i_v_last_action;
DROP INDEX IF EXISTS public.i_v_first_action;
DROP INDEX IF EXISTS public.i_p_v_visit;
DROP INDEX IF EXISTS public.i_p_v_project;
DROP INDEX IF EXISTS public.i_l_v_visit;
DROP INDEX IF EXISTS public.i_l_v_locale;
DROP INDEX IF EXISTS public.i_d_referrer_key;
DROP INDEX IF EXISTS public.i_analytics_dim_projects_fact_visits_on_project_and_visit_ids;
DROP INDEX IF EXISTS public.i_analytics_dim_locales_fact_visits_on_locale_and_visit_ids;
ALTER TABLE IF EXISTS ONLY public.wise_voice_flags DROP CONSTRAINT IF EXISTS wise_voice_flags_pkey;
ALTER TABLE IF EXISTS ONLY public.webhooks_subscriptions DROP CONSTRAINT IF EXISTS webhooks_subscriptions_pkey;
ALTER TABLE IF EXISTS ONLY public.webhooks_deliveries DROP CONSTRAINT IF EXISTS webhooks_deliveries_pkey;
ALTER TABLE IF EXISTS ONLY public.reactions DROP CONSTRAINT IF EXISTS votes_pkey;
ALTER TABLE IF EXISTS ONLY public.volunteering_volunteers DROP CONSTRAINT IF EXISTS volunteering_volunteers_pkey;
ALTER TABLE IF EXISTS ONLY public.volunteering_causes DROP CONSTRAINT IF EXISTS volunteering_causes_pkey;
ALTER TABLE IF EXISTS ONLY public.verification_verifications DROP CONSTRAINT IF EXISTS verification_verifications_pkey;
ALTER TABLE IF EXISTS ONLY public.id_id_card_lookup_id_cards DROP CONSTRAINT IF EXISTS verification_id_cards_pkey;
ALTER TABLE IF EXISTS ONLY public.users DROP CONSTRAINT IF EXISTS users_pkey;
ALTER TABLE IF EXISTS ONLY public.user_custom_fields_representativeness_ref_distributions DROP CONSTRAINT IF EXISTS user_custom_fields_representativeness_ref_distributions_pkey;
ALTER TABLE IF EXISTS ONLY public.text_images DROP CONSTRAINT IF EXISTS text_images_pkey;
ALTER TABLE IF EXISTS ONLY public.tenants DROP CONSTRAINT IF EXISTS tenants_pkey;
ALTER TABLE IF EXISTS ONLY public.surveys_responses DROP CONSTRAINT IF EXISTS surveys_responses_pkey;
ALTER TABLE IF EXISTS ONLY public.static_pages_spaces DROP CONSTRAINT IF EXISTS static_pages_spaces_pkey;
ALTER TABLE IF EXISTS ONLY public.static_pages_global_topics DROP CONSTRAINT IF EXISTS static_pages_global_topics_pkey;
ALTER TABLE IF EXISTS ONLY public.spam_reports DROP CONSTRAINT IF EXISTS spam_reports_pkey;
ALTER TABLE IF EXISTS ONLY public.spaces DROP CONSTRAINT IF EXISTS spaces_pkey;
ALTER TABLE IF EXISTS ONLY public.sms_deliveries DROP CONSTRAINT IF EXISTS sms_deliveries_pkey;
ALTER TABLE IF EXISTS ONLY public.schema_migrations DROP CONSTRAINT IF EXISTS schema_migrations_pkey;
ALTER TABLE IF EXISTS public.admin_publications DROP CONSTRAINT IF EXISTS scheduled_fields_both_or_neither;
ALTER TABLE IF EXISTS ONLY public.report_builder_reports DROP CONSTRAINT IF EXISTS report_builder_reports_pkey;
ALTER TABLE IF EXISTS ONLY public.report_builder_published_graph_data_units DROP CONSTRAINT IF EXISTS report_builder_published_graph_data_units_pkey;
ALTER TABLE IF EXISTS ONLY public.que_values DROP CONSTRAINT IF EXISTS que_values_pkey;
ALTER TABLE IF EXISTS ONLY public.que_lockers DROP CONSTRAINT IF EXISTS que_lockers_pkey;
ALTER TABLE IF EXISTS ONLY public.que_jobs DROP CONSTRAINT IF EXISTS que_jobs_pkey;
ALTER TABLE IF EXISTS ONLY public.pulse_checks DROP CONSTRAINT IF EXISTS pulse_checks_pkey;
ALTER TABLE IF EXISTS ONLY public.public_api_api_clients DROP CONSTRAINT IF EXISTS public_api_api_clients_pkey;
ALTER TABLE IF EXISTS ONLY public.projects DROP CONSTRAINT IF EXISTS projects_pkey;
ALTER TABLE IF EXISTS ONLY public.projects_global_topics DROP CONSTRAINT IF EXISTS projects_global_topics_pkey;
ALTER TABLE IF EXISTS ONLY public.project_reviews DROP CONSTRAINT IF EXISTS project_reviews_pkey;
ALTER TABLE IF EXISTS ONLY public.project_imports DROP CONSTRAINT IF EXISTS project_imports_pkey;
ALTER TABLE IF EXISTS ONLY public.project_images DROP CONSTRAINT IF EXISTS project_images_pkey;
ALTER TABLE IF EXISTS ONLY public.project_folders_folders DROP CONSTRAINT IF EXISTS project_folders_pkey;
ALTER TABLE IF EXISTS ONLY public.project_folders_images DROP CONSTRAINT IF EXISTS project_folder_images_pkey;
ALTER TABLE IF EXISTS ONLY public.project_folders_files DROP CONSTRAINT IF EXISTS project_folder_files_pkey;
ALTER TABLE IF EXISTS ONLY public.project_files DROP CONSTRAINT IF EXISTS project_files_pkey;
ALTER TABLE IF EXISTS ONLY public.polls_responses DROP CONSTRAINT IF EXISTS polls_responses_pkey;
ALTER TABLE IF EXISTS ONLY public.polls_response_options DROP CONSTRAINT IF EXISTS polls_response_options_pkey;
ALTER TABLE IF EXISTS ONLY public.polls_questions DROP CONSTRAINT IF EXISTS polls_questions_pkey;
ALTER TABLE IF EXISTS ONLY public.polls_options DROP CONSTRAINT IF EXISTS polls_options_pkey;
ALTER TABLE IF EXISTS public.phases DROP CONSTRAINT IF EXISTS phases_start_before_end;
ALTER TABLE IF EXISTS ONLY public.phases DROP CONSTRAINT IF EXISTS phases_pkey;
ALTER TABLE IF EXISTS ONLY public.phase_files DROP CONSTRAINT IF EXISTS phase_files_pkey;
ALTER TABLE IF EXISTS ONLY public.permissions DROP CONSTRAINT IF EXISTS permissions_pkey;
ALTER TABLE IF EXISTS ONLY public.permissions_custom_fields DROP CONSTRAINT IF EXISTS permissions_custom_fields_pkey;
ALTER TABLE IF EXISTS ONLY public.participation_locations DROP CONSTRAINT IF EXISTS participation_locations_pkey;
ALTER TABLE IF EXISTS ONLY public.static_pages DROP CONSTRAINT IF EXISTS pages_pkey;
ALTER TABLE IF EXISTS ONLY public.static_page_files DROP CONSTRAINT IF EXISTS page_files_pkey;
ALTER TABLE IF EXISTS ONLY public.onboarding_campaign_dismissals DROP CONSTRAINT IF EXISTS onboarding_campaign_dismissals_pkey;
ALTER TABLE IF EXISTS ONLY public.official_feedbacks DROP CONSTRAINT IF EXISTS official_feedbacks_pkey;
ALTER TABLE IF EXISTS ONLY public.oauth_applications DROP CONSTRAINT IF EXISTS oauth_applications_pkey;
ALTER TABLE IF EXISTS ONLY public.oauth_access_tokens DROP CONSTRAINT IF EXISTS oauth_access_tokens_pkey;
ALTER TABLE IF EXISTS ONLY public.oauth_access_grants DROP CONSTRAINT IF EXISTS oauth_access_grants_pkey;
ALTER TABLE IF EXISTS ONLY public.notifications DROP CONSTRAINT IF EXISTS notifications_pkey;
ALTER TABLE IF EXISTS ONLY public.nav_bar_items DROP CONSTRAINT IF EXISTS nav_bar_items_pkey;
ALTER TABLE IF EXISTS ONLY public.moderation_moderation_statuses DROP CONSTRAINT IF EXISTS moderation_statuses_pkey;
ALTER TABLE IF EXISTS public.ai_assistant_messages DROP CONSTRAINT IF EXISTS message_has_an_audience;
ALTER TABLE IF EXISTS ONLY public.memberships DROP CONSTRAINT IF EXISTS memberships_pkey;
ALTER TABLE IF EXISTS ONLY public.maps_map_configs DROP CONSTRAINT IF EXISTS maps_map_configs_pkey;
ALTER TABLE IF EXISTS ONLY public.maps_layers DROP CONSTRAINT IF EXISTS maps_layers_pkey;
ALTER TABLE IF EXISTS ONLY public.machine_translations_machine_translations DROP CONSTRAINT IF EXISTS machine_translations_machine_translations_pkey;
ALTER TABLE IF EXISTS ONLY public.jobs_trackers DROP CONSTRAINT IF EXISTS jobs_trackers_pkey;
ALTER TABLE IF EXISTS ONLY public.invites DROP CONSTRAINT IF EXISTS invites_pkey;
ALTER TABLE IF EXISTS ONLY public.invites_imports DROP CONSTRAINT IF EXISTS invites_imports_pkey;
ALTER TABLE IF EXISTS ONLY public.internal_comments DROP CONSTRAINT IF EXISTS internal_comments_pkey;
ALTER TABLE IF EXISTS ONLY public.input_topics DROP CONSTRAINT IF EXISTS input_topics_pkey;
ALTER TABLE IF EXISTS ONLY public.input_review_items DROP CONSTRAINT IF EXISTS input_review_items_pkey;
ALTER TABLE IF EXISTS ONLY public.impact_tracking_sessions DROP CONSTRAINT IF EXISTS impact_tracking_sessions_pkey;
ALTER TABLE IF EXISTS ONLY public.impact_tracking_salts DROP CONSTRAINT IF EXISTS impact_tracking_salts_pkey;
ALTER TABLE IF EXISTS ONLY public.impact_tracking_pageviews DROP CONSTRAINT IF EXISTS impact_tracking_pageviews_pkey;
ALTER TABLE IF EXISTS ONLY public.identities DROP CONSTRAINT IF EXISTS identities_pkey;
ALTER TABLE IF EXISTS ONLY public.ideas DROP CONSTRAINT IF EXISTS ideas_pkey;
ALTER TABLE IF EXISTS ONLY public.ideas_phases DROP CONSTRAINT IF EXISTS ideas_phases_pkey;
ALTER TABLE IF EXISTS ONLY public.ideas_input_topics DROP CONSTRAINT IF EXISTS ideas_input_topics_pkey;
ALTER TABLE IF EXISTS ONLY public.idea_statuses DROP CONSTRAINT IF EXISTS idea_statuses_pkey;
ALTER TABLE IF EXISTS ONLY public.idea_spam_checks DROP CONSTRAINT IF EXISTS idea_spam_checks_pkey;
ALTER TABLE IF EXISTS ONLY public.idea_relations DROP CONSTRAINT IF EXISTS idea_relations_pkey;
ALTER TABLE IF EXISTS ONLY public.idea_imports DROP CONSTRAINT IF EXISTS idea_imports_pkey;
ALTER TABLE IF EXISTS ONLY public.idea_import_files DROP CONSTRAINT IF EXISTS idea_import_files_pkey;
ALTER TABLE IF EXISTS ONLY public.idea_images DROP CONSTRAINT IF EXISTS idea_images_pkey;
ALTER TABLE IF EXISTS ONLY public.idea_files DROP CONSTRAINT IF EXISTS idea_files_pkey;
ALTER TABLE IF EXISTS ONLY public.idea_exposures DROP CONSTRAINT IF EXISTS idea_exposures_pkey;
ALTER TABLE IF EXISTS ONLY public.idea_answer_edits DROP CONSTRAINT IF EXISTS idea_answer_edits_pkey;
ALTER TABLE IF EXISTS ONLY public.groups_projects DROP CONSTRAINT IF EXISTS groups_projects_pkey;
ALTER TABLE IF EXISTS ONLY public.groups DROP CONSTRAINT IF EXISTS groups_pkey;
ALTER TABLE IF EXISTS ONLY public.groups_permissions DROP CONSTRAINT IF EXISTS groups_permissions_pkey;
ALTER TABLE IF EXISTS ONLY public.global_topics DROP CONSTRAINT IF EXISTS global_topics_pkey;
ALTER TABLE IF EXISTS ONLY public.form_logic_rules DROP CONSTRAINT IF EXISTS form_logic_rules_pkey;
ALTER TABLE IF EXISTS ONLY public.form_logic_conditions DROP CONSTRAINT IF EXISTS form_logic_conditions_pkey;
ALTER TABLE IF EXISTS ONLY public.form_logic_condition_options DROP CONSTRAINT IF EXISTS form_logic_condition_options_pkey;
ALTER TABLE IF EXISTS ONLY public.followers DROP CONSTRAINT IF EXISTS followers_pkey;
ALTER TABLE IF EXISTS ONLY public.flag_inappropriate_content_inappropriate_content_flags DROP CONSTRAINT IF EXISTS flag_inappropriate_content_inappropriate_content_flags_pkey;
ALTER TABLE IF EXISTS ONLY public.files_transcripts DROP CONSTRAINT IF EXISTS files_transcripts_pkey;
ALTER TABLE IF EXISTS ONLY public.files_projects DROP CONSTRAINT IF EXISTS files_projects_pkey;
ALTER TABLE IF EXISTS ONLY public.files_previews DROP CONSTRAINT IF EXISTS files_previews_pkey;
ALTER TABLE IF EXISTS ONLY public.files DROP CONSTRAINT IF EXISTS files_pkey;
ALTER TABLE IF EXISTS ONLY public.file_attachments DROP CONSTRAINT IF EXISTS file_attachments_pkey;
ALTER TABLE IF EXISTS ONLY public.export_result_files DROP CONSTRAINT IF EXISTS export_result_files_pkey;
ALTER TABLE IF EXISTS ONLY public.experiments DROP CONSTRAINT IF EXISTS experiments_pkey;
ALTER TABLE IF EXISTS ONLY public.events DROP CONSTRAINT IF EXISTS events_pkey;
ALTER TABLE IF EXISTS ONLY public.events_attendances DROP CONSTRAINT IF EXISTS events_attendances_pkey;
ALTER TABLE IF EXISTS ONLY public.event_images DROP CONSTRAINT IF EXISTS event_images_pkey;
ALTER TABLE IF EXISTS ONLY public.event_files DROP CONSTRAINT IF EXISTS event_files_pkey;
ALTER TABLE IF EXISTS ONLY public.embeddings_similarities DROP CONSTRAINT IF EXISTS embeddings_similarities_pkey;
ALTER TABLE IF EXISTS ONLY public.email_campaigns_unsubscription_tokens DROP CONSTRAINT IF EXISTS email_campaigns_unsubscription_tokens_pkey;
ALTER TABLE IF EXISTS ONLY public.email_campaigns_examples DROP CONSTRAINT IF EXISTS email_campaigns_examples_pkey;
ALTER TABLE IF EXISTS ONLY public.email_campaigns_deliveries DROP CONSTRAINT IF EXISTS email_campaigns_deliveries_pkey;
ALTER TABLE IF EXISTS ONLY public.email_campaigns_consents DROP CONSTRAINT IF EXISTS email_campaigns_consents_pkey;
ALTER TABLE IF EXISTS ONLY public.email_campaigns_campaigns DROP CONSTRAINT IF EXISTS email_campaigns_campaigns_pkey;
ALTER TABLE IF EXISTS ONLY public.email_campaigns_campaigns_groups DROP CONSTRAINT IF EXISTS email_campaigns_campaigns_groups_pkey;
ALTER TABLE IF EXISTS ONLY public.email_campaigns_campaign_email_commands DROP CONSTRAINT IF EXISTS email_campaigns_campaign_email_commands_pkey;
ALTER TABLE IF EXISTS ONLY public.email_bans DROP CONSTRAINT IF EXISTS email_bans_pkey;
ALTER TABLE IF EXISTS ONLY public.default_input_topics DROP CONSTRAINT IF EXISTS default_input_topics_pkey;
ALTER TABLE IF EXISTS ONLY public.custom_forms DROP CONSTRAINT IF EXISTS custom_forms_pkey;
ALTER TABLE IF EXISTS ONLY public.custom_fields DROP CONSTRAINT IF EXISTS custom_fields_resource_id_ordering_unique;
ALTER TABLE IF EXISTS ONLY public.custom_fields DROP CONSTRAINT IF EXISTS custom_fields_pkey;
ALTER TABLE IF EXISTS ONLY public.custom_field_options DROP CONSTRAINT IF EXISTS custom_field_options_pkey;
ALTER TABLE IF EXISTS ONLY public.custom_field_options DROP CONSTRAINT IF EXISTS custom_field_options_field_id_ordering_unique;
ALTER TABLE IF EXISTS ONLY public.custom_field_option_images DROP CONSTRAINT IF EXISTS custom_field_option_images_pkey;
ALTER TABLE IF EXISTS ONLY public.custom_field_matrix_statements DROP CONSTRAINT IF EXISTS custom_field_matrix_statements_pkey;
ALTER TABLE IF EXISTS ONLY public.custom_field_matrix_statements DROP CONSTRAINT IF EXISTS custom_field_matrix_statements_field_id_ordering_unique;
ALTER TABLE IF EXISTS ONLY public.custom_field_bins DROP CONSTRAINT IF EXISTS custom_field_bins_pkey;
ALTER TABLE IF EXISTS ONLY public.custom_field_answers DROP CONSTRAINT IF EXISTS custom_field_answers_pkey;
ALTER TABLE IF EXISTS ONLY public.cosponsorships DROP CONSTRAINT IF EXISTS cosponsorships_pkey;
ALTER TABLE IF EXISTS ONLY public.content_builder_query_snapshots DROP CONSTRAINT IF EXISTS content_builder_query_snapshots_pkey;
ALTER TABLE IF EXISTS ONLY public.content_builder_layouts DROP CONSTRAINT IF EXISTS content_builder_layouts_pkey;
ALTER TABLE IF EXISTS ONLY public.content_builder_layout_images DROP CONSTRAINT IF EXISTS content_builder_layout_images_pkey;
ALTER TABLE IF EXISTS ONLY public.content_builder_custom_blocks DROP CONSTRAINT IF EXISTS content_builder_custom_blocks_pkey;
ALTER TABLE IF EXISTS ONLY public.content_builder_custom_block_versions DROP CONSTRAINT IF EXISTS content_builder_custom_block_versions_pkey;
ALTER TABLE IF EXISTS ONLY public.confirmations DROP CONSTRAINT IF EXISTS confirmations_pkey;
ALTER TABLE IF EXISTS ONLY public.common_passwords DROP CONSTRAINT IF EXISTS common_passwords_pkey;
ALTER TABLE IF EXISTS ONLY public.comments DROP CONSTRAINT IF EXISTS comments_pkey;
ALTER TABLE IF EXISTS ONLY public.claim_tokens DROP CONSTRAINT IF EXISTS claim_tokens_pkey;
ALTER TABLE IF EXISTS ONLY public.baskets DROP CONSTRAINT IF EXISTS baskets_pkey;
ALTER TABLE IF EXISTS ONLY public.baskets_ideas DROP CONSTRAINT IF EXISTS baskets_ideas_pkey;
ALTER TABLE IF EXISTS ONLY public.authoring_assistance_responses DROP CONSTRAINT IF EXISTS authoring_assistance_responses_pkey;
ALTER TABLE IF EXISTS ONLY public.areas_static_pages DROP CONSTRAINT IF EXISTS areas_static_pages_pkey;
ALTER TABLE IF EXISTS ONLY public.areas_projects DROP CONSTRAINT IF EXISTS areas_projects_pkey;
ALTER TABLE IF EXISTS ONLY public.areas DROP CONSTRAINT IF EXISTS areas_pkey;
ALTER TABLE IF EXISTS ONLY public.ar_internal_metadata DROP CONSTRAINT IF EXISTS ar_internal_metadata_pkey;
ALTER TABLE IF EXISTS ONLY public.app_configurations DROP CONSTRAINT IF EXISTS app_configurations_pkey;
ALTER TABLE IF EXISTS ONLY public.analytics_fact_visits DROP CONSTRAINT IF EXISTS analytics_fact_visits_pkey;
ALTER TABLE IF EXISTS ONLY public.analytics_dimension_types DROP CONSTRAINT IF EXISTS analytics_dimension_types_pkey;
ALTER TABLE IF EXISTS ONLY public.analytics_dimension_referrer_types DROP CONSTRAINT IF EXISTS analytics_dimension_referrer_types_pkey;
ALTER TABLE IF EXISTS ONLY public.analytics_dimension_locales DROP CONSTRAINT IF EXISTS analytics_dimension_locales_pkey;
ALTER TABLE IF EXISTS ONLY public.analytics_dimension_dates DROP CONSTRAINT IF EXISTS analytics_dimension_dates_pkey;
ALTER TABLE IF EXISTS ONLY public.analysis_tags DROP CONSTRAINT IF EXISTS analysis_tags_pkey;
ALTER TABLE IF EXISTS ONLY public.analysis_taggings DROP CONSTRAINT IF EXISTS analysis_taggings_pkey;
ALTER TABLE IF EXISTS ONLY public.analysis_summaries DROP CONSTRAINT IF EXISTS analysis_summaries_pkey;
ALTER TABLE IF EXISTS ONLY public.analysis_questions DROP CONSTRAINT IF EXISTS analysis_questions_pkey;
ALTER TABLE IF EXISTS ONLY public.analysis_moved_taggings DROP CONSTRAINT IF EXISTS analysis_moved_taggings_pkey;
ALTER TABLE IF EXISTS ONLY public.analysis_insights DROP CONSTRAINT IF EXISTS analysis_insights_pkey;
ALTER TABLE IF EXISTS ONLY public.analysis_heatmap_cells DROP CONSTRAINT IF EXISTS analysis_heatmap_cells_pkey;
ALTER TABLE IF EXISTS ONLY public.analysis_comments_summaries DROP CONSTRAINT IF EXISTS analysis_comments_summaries_pkey;
ALTER TABLE IF EXISTS ONLY public.analysis_chats DROP CONSTRAINT IF EXISTS analysis_chats_pkey;
ALTER TABLE IF EXISTS ONLY public.analysis_background_tasks DROP CONSTRAINT IF EXISTS analysis_background_tasks_pkey;
ALTER TABLE IF EXISTS ONLY public.analysis_auto_tag_runs DROP CONSTRAINT IF EXISTS analysis_auto_tag_runs_pkey;
ALTER TABLE IF EXISTS ONLY public.analysis_analyses DROP CONSTRAINT IF EXISTS analysis_analyses_pkey;
ALTER TABLE IF EXISTS ONLY public.analysis_additional_custom_fields DROP CONSTRAINT IF EXISTS analysis_analyses_custom_fields_pkey;
ALTER TABLE IF EXISTS ONLY public.ai_assistant_tool_calls DROP CONSTRAINT IF EXISTS ai_assistant_tool_calls_pkey;
ALTER TABLE IF EXISTS ONLY public.ai_assistant_runs DROP CONSTRAINT IF EXISTS ai_assistant_runs_pkey;
ALTER TABLE IF EXISTS ONLY public.ai_assistant_messages DROP CONSTRAINT IF EXISTS ai_assistant_messages_pkey;
ALTER TABLE IF EXISTS ONLY public.ai_assistant_conversations DROP CONSTRAINT IF EXISTS ai_assistant_conversations_pkey;
ALTER TABLE IF EXISTS ONLY public.admin_publications DROP CONSTRAINT IF EXISTS admin_publications_pkey;
ALTER TABLE IF EXISTS ONLY public.activities DROP CONSTRAINT IF EXISTS activities_pkey;
ALTER TABLE IF EXISTS public.que_jobs ALTER COLUMN id DROP DEFAULT;
DROP TABLE IF EXISTS public.wise_voice_flags;
DROP TABLE IF EXISTS public.webhooks_subscriptions;
DROP TABLE IF EXISTS public.webhooks_deliveries;
DROP TABLE IF EXISTS public.verification_verifications;
DROP TABLE IF EXISTS public.text_images;
DROP TABLE IF EXISTS public.tenants;
DROP TABLE IF EXISTS public.surveys_responses;
DROP TABLE IF EXISTS public.static_pages_spaces;
DROP TABLE IF EXISTS public.static_pages_global_topics;
DROP TABLE IF EXISTS public.static_pages;
DROP TABLE IF EXISTS public.static_page_files;
DROP TABLE IF EXISTS public.spam_reports;
DROP TABLE IF EXISTS public.spaces;
DROP TABLE IF EXISTS public.sms_deliveries;
DROP TABLE IF EXISTS public.schema_migrations;
DROP VIEW IF EXISTS public.reporting_user_question_answers;
DROP VIEW IF EXISTS public.reporting_users;
DROP VIEW IF EXISTS public.reporting_staff_activities;
DROP VIEW IF EXISTS public.reporting_reports;
DROP VIEW IF EXISTS public.reporting_registrations;
DROP VIEW IF EXISTS public.reporting_reference_distributions;
DROP TABLE IF EXISTS public.user_custom_fields_representativeness_ref_distributions;
DROP VIEW IF EXISTS public.reporting_platform_baselines;
DROP VIEW IF EXISTS public.reporting_sessions;
DROP VIEW IF EXISTS public.reporting_projects;
DROP VIEW IF EXISTS public.reporting_phases;
DROP VIEW IF EXISTS public.reporting_participants;
DROP VIEW IF EXISTS public.reporting_pageviews;
DROP VIEW IF EXISTS public.reporting_official_feedbacks;
DROP VIEW IF EXISTS public.reporting_invites;
DROP VIEW IF EXISTS public.reporting_inputs;
DROP VIEW IF EXISTS public.reporting_input_votes;
DROP VIEW IF EXISTS public.reporting_input_tags;
DROP VIEW IF EXISTS public.reporting_input_status_changes;
DROP VIEW IF EXISTS public.reporting_input_reactions;
DROP VIEW IF EXISTS public.reporting_input_phases;
DROP VIEW IF EXISTS public.reporting_input_imports;
DROP VIEW IF EXISTS public.reporting_input_analysis_tags;
DROP VIEW IF EXISTS public.reporting_events;
DROP VIEW IF EXISTS public.reporting_email_deliveries;
DROP VIEW IF EXISTS public.reporting_contributions;
DROP VIEW IF EXISTS public.reporting_community_monitor_scores;
DROP VIEW IF EXISTS public.reporting_input_question_answers;
DROP VIEW IF EXISTS public.reporting_comments;
DROP VIEW IF EXISTS public.reporting_analysis_insights;
DROP VIEW IF EXISTS public.reporting_analysis_heatmap_cells;
DROP TABLE IF EXISTS public.report_builder_reports;
DROP TABLE IF EXISTS public.report_builder_published_graph_data_units;
DROP TABLE IF EXISTS public.que_values;
DROP TABLE IF EXISTS public.que_lockers;
DROP SEQUENCE IF EXISTS public.que_jobs_id_seq;
DROP TABLE IF EXISTS public.pulse_checks;
DROP TABLE IF EXISTS public.public_api_api_clients;
DROP TABLE IF EXISTS public.projects_global_topics;
DROP TABLE IF EXISTS public.project_reviews;
DROP TABLE IF EXISTS public.project_imports;
DROP TABLE IF EXISTS public.project_images;
DROP TABLE IF EXISTS public.project_folders_images;
DROP TABLE IF EXISTS public.project_folders_folders;
DROP TABLE IF EXISTS public.project_folders_files;
DROP TABLE IF EXISTS public.project_files;
DROP TABLE IF EXISTS public.polls_response_options;
DROP TABLE IF EXISTS public.polls_questions;
DROP TABLE IF EXISTS public.polls_options;
DROP TABLE IF EXISTS public.phase_files;
DROP TABLE IF EXISTS public.permissions_custom_fields;
DROP TABLE IF EXISTS public.permissions;
DROP TABLE IF EXISTS public.participation_locations;
DROP TABLE IF EXISTS public.onboarding_campaign_dismissals;
DROP TABLE IF EXISTS public.oauth_applications;
DROP TABLE IF EXISTS public.oauth_access_tokens;
DROP TABLE IF EXISTS public.oauth_access_grants;
DROP TABLE IF EXISTS public.notifications;
DROP TABLE IF EXISTS public.nav_bar_items;
DROP VIEW IF EXISTS public.moderation_moderations;
DROP TABLE IF EXISTS public.moderation_moderation_statuses;
DROP TABLE IF EXISTS public.memberships;
DROP TABLE IF EXISTS public.maps_map_configs;
DROP TABLE IF EXISTS public.maps_layers;
DROP TABLE IF EXISTS public.machine_translations_machine_translations;
DROP TABLE IF EXISTS public.jobs_trackers;
DROP TABLE IF EXISTS public.invites_imports;
DROP TABLE IF EXISTS public.internal_comments;
DROP TABLE IF EXISTS public.input_topics;
DROP TABLE IF EXISTS public.input_review_items;
DROP TABLE IF EXISTS public.impact_tracking_salts;
DROP TABLE IF EXISTS public.impact_tracking_pageviews;
DROP TABLE IF EXISTS public.identities;
DROP TABLE IF EXISTS public.ideas_phases;
DROP TABLE IF EXISTS public.ideas_input_topics;
DROP VIEW IF EXISTS public.idea_trending_infos;
DROP TABLE IF EXISTS public.idea_spam_checks;
DROP TABLE IF EXISTS public.idea_relations;
DROP TABLE IF EXISTS public.idea_imports;
DROP TABLE IF EXISTS public.idea_import_files;
DROP TABLE IF EXISTS public.idea_images;
DROP TABLE IF EXISTS public.idea_files;
DROP TABLE IF EXISTS public.idea_exposures;
DROP TABLE IF EXISTS public.idea_answer_edits;
DROP TABLE IF EXISTS public.id_id_card_lookup_id_cards;
DROP TABLE IF EXISTS public.groups_projects;
DROP TABLE IF EXISTS public.groups_permissions;
DROP TABLE IF EXISTS public.groups;
DROP TABLE IF EXISTS public.global_topics;
DROP TABLE IF EXISTS public.form_logic_rules;
DROP TABLE IF EXISTS public.form_logic_conditions;
DROP TABLE IF EXISTS public.form_logic_condition_options;
DROP TABLE IF EXISTS public.followers;
DROP TABLE IF EXISTS public.flag_inappropriate_content_inappropriate_content_flags;
DROP TABLE IF EXISTS public.files_transcripts;
DROP TABLE IF EXISTS public.files_projects;
DROP TABLE IF EXISTS public.files_previews;
DROP TABLE IF EXISTS public.files;
DROP TABLE IF EXISTS public.file_attachments;
DROP TABLE IF EXISTS public.export_result_files;
DROP TABLE IF EXISTS public.experiments;
DROP TABLE IF EXISTS public.event_images;
DROP TABLE IF EXISTS public.event_files;
DROP TABLE IF EXISTS public.embeddings_similarities;
DROP TABLE IF EXISTS public.email_campaigns_unsubscription_tokens;
DROP TABLE IF EXISTS public.email_campaigns_examples;
DROP TABLE IF EXISTS public.email_campaigns_consents;
DROP TABLE IF EXISTS public.email_campaigns_campaigns_groups;
DROP TABLE IF EXISTS public.email_campaigns_campaign_email_commands;
DROP TABLE IF EXISTS public.email_bans;
DROP TABLE IF EXISTS public.default_input_topics;
DROP TABLE IF EXISTS public.custom_forms;
DROP TABLE IF EXISTS public.custom_fields;
DROP TABLE IF EXISTS public.custom_field_options;
DROP TABLE IF EXISTS public.custom_field_option_images;
DROP TABLE IF EXISTS public.custom_field_matrix_statements;
DROP TABLE IF EXISTS public.custom_field_bins;
DROP TABLE IF EXISTS public.custom_field_answers;
DROP TABLE IF EXISTS public.cosponsorships;
DROP TABLE IF EXISTS public.content_builder_query_snapshots;
DROP TABLE IF EXISTS public.content_builder_layouts;
DROP TABLE IF EXISTS public.content_builder_layout_images;
DROP TABLE IF EXISTS public.content_builder_custom_blocks;
DROP TABLE IF EXISTS public.content_builder_custom_block_versions;
DROP TABLE IF EXISTS public.confirmations;
DROP TABLE IF EXISTS public.common_passwords;
DROP TABLE IF EXISTS public.claim_tokens;
DROP TABLE IF EXISTS public.baskets_ideas;
DROP TABLE IF EXISTS public.authoring_assistance_responses;
DROP TABLE IF EXISTS public.areas_static_pages;
DROP TABLE IF EXISTS public.areas_projects;
DROP TABLE IF EXISTS public.areas;
DROP TABLE IF EXISTS public.ar_internal_metadata;
DROP TABLE IF EXISTS public.app_configurations;
DROP TABLE IF EXISTS public.analytics_fact_visits;
DROP VIEW IF EXISTS public.analytics_fact_sessions;
DROP TABLE IF EXISTS public.impact_tracking_sessions;
DROP VIEW IF EXISTS public.analytics_fact_registrations;
DROP TABLE IF EXISTS public.invites;
DROP VIEW IF EXISTS public.analytics_fact_project_statuses;
DROP VIEW IF EXISTS public.analytics_fact_posts;
DROP VIEW IF EXISTS public.analytics_fact_participations;
DROP TABLE IF EXISTS public.volunteering_volunteers;
DROP TABLE IF EXISTS public.volunteering_causes;
DROP TABLE IF EXISTS public.reactions;
DROP TABLE IF EXISTS public.polls_responses;
DROP TABLE IF EXISTS public.phases;
DROP TABLE IF EXISTS public.ideas;
DROP TABLE IF EXISTS public.events_attendances;
DROP TABLE IF EXISTS public.comments;
DROP TABLE IF EXISTS public.baskets;
DROP VIEW IF EXISTS public.analytics_fact_events;
DROP TABLE IF EXISTS public.events;
DROP VIEW IF EXISTS public.analytics_fact_email_deliveries;
DROP TABLE IF EXISTS public.email_campaigns_deliveries;
DROP TABLE IF EXISTS public.email_campaigns_campaigns;
DROP VIEW IF EXISTS public.analytics_dimension_users;
DROP TABLE IF EXISTS public.users;
DROP TABLE IF EXISTS public.analytics_dimension_types;
DROP VIEW IF EXISTS public.analytics_dimension_statuses;
DROP TABLE IF EXISTS public.idea_statuses;
DROP TABLE IF EXISTS public.analytics_dimension_referrer_types;
DROP TABLE IF EXISTS public.analytics_dimension_projects_fact_visits;
DROP VIEW IF EXISTS public.analytics_dimension_projects;
DROP TABLE IF EXISTS public.projects;
DROP TABLE IF EXISTS public.analytics_dimension_locales_fact_visits;
DROP TABLE IF EXISTS public.analytics_dimension_locales;
DROP TABLE IF EXISTS public.analytics_dimension_dates;
DROP VIEW IF EXISTS public.analytics_build_feedbacks;
DROP TABLE IF EXISTS public.official_feedbacks;
DROP TABLE IF EXISTS public.analysis_tags;
DROP TABLE IF EXISTS public.analysis_taggings;
DROP TABLE IF EXISTS public.analysis_summaries;
DROP TABLE IF EXISTS public.analysis_questions;
DROP TABLE IF EXISTS public.analysis_moved_taggings;
DROP TABLE IF EXISTS public.analysis_insights;
DROP TABLE IF EXISTS public.analysis_heatmap_cells;
DROP TABLE IF EXISTS public.analysis_comments_summaries;
DROP TABLE IF EXISTS public.analysis_chats;
DROP TABLE IF EXISTS public.analysis_background_tasks;
DROP TABLE IF EXISTS public.analysis_auto_tag_runs;
DROP TABLE IF EXISTS public.analysis_analyses;
DROP TABLE IF EXISTS public.analysis_additional_custom_fields;
DROP TABLE IF EXISTS public.ai_assistant_tool_calls;
DROP TABLE IF EXISTS public.ai_assistant_runs;
DROP TABLE IF EXISTS public.ai_assistant_messages;
DROP TABLE IF EXISTS public.ai_assistant_conversations;
DROP TABLE IF EXISTS public.admin_publications;
DROP TABLE IF EXISTS public.activities;
DROP FUNCTION IF EXISTS public.que_state_notify();
DROP FUNCTION IF EXISTS public.que_job_notify();
DROP FUNCTION IF EXISTS public.que_determine_job_state(job public.que_jobs);
DROP TABLE IF EXISTS public.que_jobs;
DROP FUNCTION IF EXISTS public.que_validate_tags(tags_array jsonb);
DROP EXTENSION IF EXISTS vector;
DROP EXTENSION IF EXISTS "uuid-ossp";
DROP EXTENSION IF EXISTS postgis;
DROP EXTENSION IF EXISTS pg_trgm;
DROP EXTENSION IF EXISTS pgcrypto;
DROP SCHEMA IF EXISTS shared_extensions;
DROP SCHEMA IF EXISTS public;
--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA public;


--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON SCHEMA public IS 'standard public schema';


--
-- Name: shared_extensions; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA shared_extensions;


--
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA shared_extensions;


--
-- Name: EXTENSION pgcrypto; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION pgcrypto IS 'cryptographic functions';


--
-- Name: pg_trgm; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA shared_extensions;


--
-- Name: EXTENSION pg_trgm; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION pg_trgm IS 'text similarity measurement and index searching based on trigrams';


--
-- Name: postgis; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA shared_extensions;


--
-- Name: EXTENSION postgis; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION postgis IS 'PostGIS geometry and geography spatial types and functions';


--
-- Name: uuid-ossp; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA shared_extensions;


--
-- Name: EXTENSION "uuid-ossp"; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION "uuid-ossp" IS 'generate universally unique identifiers (UUIDs)';


--
-- Name: vector; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA shared_extensions;


--
-- Name: EXTENSION vector; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION vector IS 'Open-source vector similarity search for Postgres';


--
-- Name: que_validate_tags(jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.que_validate_tags(tags_array jsonb) RETURNS boolean
    LANGUAGE sql
    AS $$
  SELECT bool_and(
    jsonb_typeof(value) = 'string'
    AND
    char_length(value::text) <= 100
  )
  FROM jsonb_array_elements(tags_array)
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: que_jobs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.que_jobs (
    priority smallint DEFAULT 100 NOT NULL,
    run_at timestamp with time zone DEFAULT now() NOT NULL,
    id bigint NOT NULL,
    job_class text NOT NULL,
    error_count integer DEFAULT 0 NOT NULL,
    last_error_message text,
    queue text DEFAULT 'default'::text NOT NULL,
    last_error_backtrace text,
    finished_at timestamp with time zone,
    expired_at timestamp with time zone,
    args jsonb DEFAULT '[]'::jsonb NOT NULL,
    data jsonb DEFAULT '{}'::jsonb NOT NULL,
    job_schema_version integer NOT NULL,
    kwargs jsonb DEFAULT '{}'::jsonb NOT NULL,
    CONSTRAINT error_length CHECK (((char_length(last_error_message) <= 500) AND (char_length(last_error_backtrace) <= 10000))),
    CONSTRAINT job_class_length CHECK ((char_length(
CASE job_class
    WHEN 'ActiveJob::QueueAdapters::QueAdapter::JobWrapper'::text THEN ((args -> 0) ->> 'job_class'::text)
    ELSE job_class
END) <= 200)),
    CONSTRAINT queue_length CHECK ((char_length(queue) <= 100)),
    CONSTRAINT valid_args CHECK ((jsonb_typeof(args) = 'array'::text)),
    CONSTRAINT valid_data CHECK (((jsonb_typeof(data) = 'object'::text) AND ((NOT (data ? 'tags'::text)) OR ((jsonb_typeof((data -> 'tags'::text)) = 'array'::text) AND (jsonb_array_length((data -> 'tags'::text)) <= 5) AND public.que_validate_tags((data -> 'tags'::text))))))
)
WITH (fillfactor='90');


--
-- Name: TABLE que_jobs; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.que_jobs IS '6';


--
-- Name: que_determine_job_state(public.que_jobs); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.que_determine_job_state(job public.que_jobs) RETURNS text
    LANGUAGE sql
    AS $$
  SELECT
    CASE
    WHEN job.expired_at  IS NOT NULL    THEN 'expired'
    WHEN job.finished_at IS NOT NULL    THEN 'finished'
    WHEN job.error_count > 0            THEN 'errored'
    WHEN job.run_at > CURRENT_TIMESTAMP THEN 'scheduled'
    ELSE                                     'ready'
    END
$$;


--
-- Name: que_job_notify(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.que_job_notify() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
  DECLARE
    locker_pid integer;
    sort_key json;
  BEGIN
    -- Don't do anything if the job is scheduled for a future time.
    IF NEW.run_at IS NOT NULL AND NEW.run_at > now() THEN
      RETURN null;
    END IF;

    -- Pick a locker to notify of the job's insertion, weighted by their number
    -- of workers. Should bounce pseudorandomly between lockers on each
    -- invocation, hence the md5-ordering, but still touch each one equally,
    -- hence the modulo using the job_id.
    SELECT pid
    INTO locker_pid
    FROM (
      SELECT *, last_value(row_number) OVER () + 1 AS count
      FROM (
        SELECT *, row_number() OVER () - 1 AS row_number
        FROM (
          SELECT *
          FROM public.que_lockers ql, generate_series(1, ql.worker_count) AS id
          WHERE
            listening AND
            queues @> ARRAY[NEW.queue] AND
            ql.job_schema_version = NEW.job_schema_version
          ORDER BY md5(pid::text || id::text)
        ) t1
      ) t2
    ) t3
    WHERE NEW.id % count = row_number;

    IF locker_pid IS NOT NULL THEN
      -- There's a size limit to what can be broadcast via LISTEN/NOTIFY, so
      -- rather than throw errors when someone enqueues a big job, just
      -- broadcast the most pertinent information, and let the locker query for
      -- the record after it's taken the lock. The worker will have to hit the
      -- DB in order to make sure the job is still visible anyway.
      SELECT row_to_json(t)
      INTO sort_key
      FROM (
        SELECT
          'job_available' AS message_type,
          NEW.queue       AS queue,
          NEW.priority    AS priority,
          NEW.id          AS id,
          -- Make sure we output timestamps as UTC ISO 8601
          to_char(NEW.run_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS run_at
      ) t;

      PERFORM pg_notify('que_listener_' || locker_pid::text, sort_key::text);
    END IF;

    RETURN null;
  END
$$;


--
-- Name: que_state_notify(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.que_state_notify() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
  DECLARE
    row record;
    message json;
    previous_state text;
    current_state text;
  BEGIN
    IF TG_OP = 'INSERT' THEN
      previous_state := 'nonexistent';
      current_state  := public.que_determine_job_state(NEW);
      row            := NEW;
    ELSIF TG_OP = 'DELETE' THEN
      previous_state := public.que_determine_job_state(OLD);
      current_state  := 'nonexistent';
      row            := OLD;
    ELSIF TG_OP = 'UPDATE' THEN
      previous_state := public.que_determine_job_state(OLD);
      current_state  := public.que_determine_job_state(NEW);

      -- If the state didn't change, short-circuit.
      IF previous_state = current_state THEN
        RETURN null;
      END IF;

      row := NEW;
    ELSE
      RAISE EXCEPTION 'Unrecognized TG_OP: %', TG_OP;
    END IF;

    SELECT row_to_json(t)
    INTO message
    FROM (
      SELECT
        'job_change' AS message_type,
        row.id       AS id,
        row.queue    AS queue,

        coalesce(row.data->'tags', '[]'::jsonb) AS tags,

        to_char(row.run_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS run_at,
        to_char(now()      AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS time,

        CASE row.job_class
        WHEN 'ActiveJob::QueueAdapters::QueAdapter::JobWrapper' THEN
          coalesce(
            row.args->0->>'job_class',
            'ActiveJob::QueueAdapters::QueAdapter::JobWrapper'
          )
        ELSE
          row.job_class
        END AS job_class,

        previous_state AS previous_state,
        current_state  AS current_state
    ) t;

    PERFORM pg_notify('que_state', message::text);

    RETURN null;
  END
$$;


--
-- Name: activities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.activities (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    item_type character varying NOT NULL,
    item_id uuid NOT NULL,
    action character varying NOT NULL,
    payload jsonb DEFAULT '{}'::jsonb NOT NULL,
    user_id uuid,
    acted_at timestamp without time zone NOT NULL,
    created_at timestamp without time zone NOT NULL,
    project_id uuid,
    channel character varying
);


--
-- Name: admin_publications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.admin_publications (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    parent_id uuid,
    lft integer NOT NULL,
    rgt integer NOT NULL,
    ordering integer,
    publication_status character varying DEFAULT 'published'::character varying NOT NULL,
    publication_id uuid,
    publication_type character varying,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    depth integer DEFAULT 0 NOT NULL,
    children_allowed boolean DEFAULT true NOT NULL,
    children_count integer DEFAULT 0 NOT NULL,
    first_published_at timestamp(6) without time zone,
    scheduled_status character varying,
    scheduled_at timestamp(6) without time zone,
    scheduled_by_id uuid
);


--
-- Name: ai_assistant_conversations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ai_assistant_conversations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid,
    subject_type character varying NOT NULL,
    subject_id uuid NOT NULL,
    surface_key character varying NOT NULL,
    locale character varying NOT NULL,
    status character varying DEFAULT 'idle'::character varying NOT NULL,
    last_error_code character varying,
    turn_started_at timestamp(6) without time zone,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: ai_assistant_messages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ai_assistant_messages (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    conversation_id uuid NOT NULL,
    "position" integer NOT NULL,
    role character varying NOT NULL,
    content text,
    file_ids uuid[] DEFAULT '{}'::uuid[] NOT NULL,
    input_tokens integer,
    output_tokens integer,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    displayed boolean DEFAULT true NOT NULL,
    replayed boolean DEFAULT true NOT NULL,
    author_id uuid,
    run_id uuid
);


--
-- Name: ai_assistant_runs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ai_assistant_runs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    conversation_id uuid NOT NULL,
    kind character varying DEFAULT ''::character varying NOT NULL,
    model character varying DEFAULT ''::character varying NOT NULL,
    usage jsonb DEFAULT '{}'::jsonb NOT NULL,
    stopped_because character varying,
    cancel_requested_at timestamp(6) without time zone,
    applied_at timestamp(6) without time zone,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: ai_assistant_tool_calls; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ai_assistant_tool_calls (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    message_id uuid NOT NULL,
    tool_use_id character varying NOT NULL,
    name character varying NOT NULL,
    arguments jsonb DEFAULT '{}'::jsonb NOT NULL,
    pinned_arguments jsonb DEFAULT '{}'::jsonb NOT NULL,
    status character varying NOT NULL,
    result text,
    decided_by_id uuid,
    decided_at timestamp(6) without time zone,
    reason text,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: analysis_additional_custom_fields; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.analysis_additional_custom_fields (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    analysis_id uuid NOT NULL,
    custom_field_id uuid NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: analysis_analyses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.analysis_analyses (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    project_id uuid,
    phase_id uuid,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    show_insights boolean DEFAULT true NOT NULL,
    main_custom_field_id uuid
);


--
-- Name: analysis_auto_tag_runs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.analysis_auto_tag_runs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    phase_id uuid NOT NULL,
    user_id uuid,
    background_task_id uuid NOT NULL,
    status character varying DEFAULT 'queued'::character varying NOT NULL,
    tags_count integer,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    done_count integer
);


--
-- Name: analysis_background_tasks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.analysis_background_tasks (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    analysis_id uuid NOT NULL,
    type character varying NOT NULL,
    state character varying NOT NULL,
    progress double precision,
    started_at timestamp(6) without time zone,
    ended_at timestamp(6) without time zone,
    auto_tagging_method character varying,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    tags_ids jsonb,
    filters jsonb DEFAULT '{}'::jsonb NOT NULL,
    last_error_class character varying
);


--
-- Name: analysis_chats; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.analysis_chats (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    phase_id uuid NOT NULL,
    user_id uuid,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    name character varying,
    deleted_at timestamp(6) without time zone
);


--
-- Name: analysis_comments_summaries; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.analysis_comments_summaries (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    idea_id uuid,
    background_task_id uuid NOT NULL,
    summary text,
    prompt text,
    accuracy double precision,
    generated_at timestamp(6) without time zone,
    comments_ids jsonb NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: analysis_heatmap_cells; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.analysis_heatmap_cells (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    analysis_id uuid NOT NULL,
    row_type character varying NOT NULL,
    row_id uuid NOT NULL,
    column_type character varying NOT NULL,
    column_id uuid NOT NULL,
    unit character varying NOT NULL,
    count integer NOT NULL,
    lift numeric(20,15) NOT NULL,
    p_value numeric(20,15) NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: analysis_insights; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.analysis_insights (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    analysis_id uuid NOT NULL,
    insightable_type character varying NOT NULL,
    insightable_id uuid NOT NULL,
    filters jsonb DEFAULT '{}'::jsonb NOT NULL,
    inputs_ids jsonb,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    custom_field_ids jsonb DEFAULT '{}'::jsonb NOT NULL
);


--
-- Name: analysis_moved_taggings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.analysis_moved_taggings (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ideas_input_topic_id uuid NOT NULL,
    tag_id uuid,
    analysis_id uuid,
    custom_field_id uuid,
    input_topic_created boolean DEFAULT false NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: analysis_questions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.analysis_questions (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    background_task_id uuid NOT NULL,
    question text,
    answer text,
    prompt text,
    q_and_a_method character varying NOT NULL,
    accuracy double precision,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    generated_at timestamp without time zone,
    chat_id uuid,
    looked_for text,
    matched_count integer,
    follow_ups jsonb DEFAULT '[]'::jsonb NOT NULL,
    feedback character varying,
    listed_filters jsonb,
    quotes jsonb DEFAULT '{}'::jsonb NOT NULL
);


--
-- Name: analysis_summaries; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.analysis_summaries (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    background_task_id uuid NOT NULL,
    summary text,
    prompt text,
    summarization_method character varying NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    accuracy double precision,
    generated_at timestamp without time zone
);


--
-- Name: analysis_taggings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.analysis_taggings (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    tag_id uuid NOT NULL,
    input_id uuid NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    background_task_id uuid
);


--
-- Name: analysis_tags; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.analysis_tags (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    name character varying NOT NULL,
    tag_type character varying NOT NULL,
    analysis_id uuid NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: official_feedbacks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.official_feedbacks (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    body_multiloc jsonb DEFAULT '{}'::jsonb,
    author_multiloc jsonb DEFAULT '{}'::jsonb,
    user_id uuid,
    idea_id uuid,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    weglot_data jsonb DEFAULT '{}'::jsonb NOT NULL
);


--
-- Name: analytics_build_feedbacks; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.analytics_build_feedbacks AS
 SELECT post_id,
    min(feedback_first_date) AS feedback_first_date,
    max(feedback_official) AS feedback_official,
    max(feedback_status_change) AS feedback_status_change
   FROM ( SELECT activities.item_id AS post_id,
            min(activities.created_at) AS feedback_first_date,
            0 AS feedback_official,
            1 AS feedback_status_change
           FROM public.activities
          WHERE (((activities.action)::text = 'changed_status'::text) AND ((activities.item_type)::text = 'Idea'::text))
          GROUP BY activities.item_id
        UNION ALL
         SELECT official_feedbacks.idea_id AS post_id,
            min(official_feedbacks.created_at) AS feedback_first_date,
            1 AS feedback_official,
            0 AS feedback_status_change
           FROM public.official_feedbacks
          GROUP BY official_feedbacks.idea_id) a
  GROUP BY post_id;


--
-- Name: analytics_dimension_dates; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.analytics_dimension_dates (
    date date NOT NULL,
    year character varying,
    month character varying,
    week date
);


--
-- Name: analytics_dimension_locales; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.analytics_dimension_locales (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    name character varying NOT NULL
);


--
-- Name: analytics_dimension_locales_fact_visits; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.analytics_dimension_locales_fact_visits (
    dimension_locale_id uuid,
    fact_visit_id uuid
);


--
-- Name: projects; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.projects (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    title_multiloc jsonb DEFAULT '{}'::jsonb,
    slug character varying,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    header_bg character varying,
    ideas_count integer DEFAULT 0 NOT NULL,
    visible_to character varying DEFAULT 'public'::character varying NOT NULL,
    description_preview_multiloc jsonb DEFAULT '{}'::jsonb,
    internal_role character varying,
    comments_count integer DEFAULT 0 NOT NULL,
    default_assignee_id uuid,
    include_all_areas boolean DEFAULT false NOT NULL,
    baskets_count integer DEFAULT 0 NOT NULL,
    votes_count bigint DEFAULT 0 NOT NULL,
    followers_count integer DEFAULT 0 NOT NULL,
    header_bg_alt_text_multiloc jsonb DEFAULT '{}'::jsonb,
    preview_token character varying NOT NULL,
    hidden boolean DEFAULT false NOT NULL,
    listed boolean DEFAULT true NOT NULL,
    track_participation_location boolean DEFAULT false NOT NULL,
    live_auto_input_topics_enabled boolean DEFAULT false NOT NULL,
    space_id uuid,
    completed_setup_steps jsonb DEFAULT '[]'::jsonb NOT NULL
);


--
-- Name: analytics_dimension_projects; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.analytics_dimension_projects AS
 SELECT id,
    title_multiloc
   FROM public.projects;


--
-- Name: analytics_dimension_projects_fact_visits; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.analytics_dimension_projects_fact_visits (
    dimension_project_id uuid,
    fact_visit_id uuid
);


--
-- Name: analytics_dimension_referrer_types; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.analytics_dimension_referrer_types (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    key character varying NOT NULL,
    name character varying NOT NULL
);


--
-- Name: idea_statuses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.idea_statuses (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    title_multiloc jsonb DEFAULT '{}'::jsonb,
    ordering integer,
    code character varying,
    color character varying,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    description_multiloc jsonb DEFAULT '{}'::jsonb,
    ideas_count integer DEFAULT 0,
    participation_method character varying DEFAULT 'ideation'::character varying NOT NULL
);


--
-- Name: analytics_dimension_statuses; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.analytics_dimension_statuses AS
 SELECT id,
    title_multiloc,
    code,
    color
   FROM public.idea_statuses;


--
-- Name: analytics_dimension_types; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.analytics_dimension_types (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    name character varying,
    parent character varying
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    email character varying,
    password_digest character varying,
    slug character varying,
    roles jsonb DEFAULT '[]'::jsonb,
    reset_password_token character varying,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    avatar character varying,
    first_name character varying,
    last_name character varying,
    locale character varying,
    bio_multiloc jsonb DEFAULT '{}'::jsonb,
    invite_status character varying,
    custom_field_values jsonb DEFAULT '{}'::jsonb,
    registration_completed_at timestamp without time zone,
    verified boolean DEFAULT false NOT NULL,
    email_confirmed_at timestamp without time zone,
    confirmation_required boolean DEFAULT true NOT NULL,
    block_start_at timestamp without time zone,
    block_reason character varying,
    block_end_at timestamp without time zone,
    new_email character varying,
    followings_count integer DEFAULT 0 NOT NULL,
    onboarding jsonb DEFAULT '{}'::jsonb NOT NULL,
    unique_code character varying,
    last_active_at timestamp(6) without time zone,
    imported boolean DEFAULT false NOT NULL,
    token_expiry_key character varying,
    phone character varying,
    new_phone character varying,
    phone_confirmed_at timestamp(6) without time zone,
    early_access_opt_ins jsonb DEFAULT '[]'::jsonb NOT NULL,
    merge_target_email character varying,
    email_bounced_at timestamp(6) without time zone,
    email_bounce_reason character varying,
    early_access_prompts jsonb DEFAULT '{}'::jsonb NOT NULL
);


--
-- Name: analytics_dimension_users; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.analytics_dimension_users AS
 SELECT id,
    COALESCE(((roles -> 0) ->> 'type'::text), 'citizen'::text) AS role,
    invite_status
   FROM public.users;


--
-- Name: email_campaigns_campaigns; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.email_campaigns_campaigns (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    type character varying NOT NULL,
    author_id uuid,
    enabled boolean,
    sender character varying,
    reply_to character varying,
    schedule jsonb DEFAULT '{}'::jsonb,
    subject_multiloc jsonb DEFAULT '{}'::jsonb,
    body_multiloc jsonb DEFAULT '{}'::jsonb,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    deliveries_count integer DEFAULT 0 NOT NULL,
    context_id uuid,
    title_multiloc jsonb DEFAULT '{}'::jsonb,
    intro_multiloc jsonb DEFAULT '{}'::jsonb,
    button_text_multiloc jsonb DEFAULT '{}'::jsonb,
    context_type character varying,
    channel character varying DEFAULT 'email'::character varying NOT NULL
);


--
-- Name: email_campaigns_deliveries; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.email_campaigns_deliveries (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    campaign_id uuid NOT NULL,
    user_id uuid NOT NULL,
    delivery_status character varying NOT NULL,
    tracked_content jsonb DEFAULT '{}'::jsonb,
    sent_at timestamp without time zone,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL
);


--
-- Name: analytics_fact_email_deliveries; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.analytics_fact_email_deliveries AS
 SELECT ecd.id,
    (ecd.sent_at)::date AS dimension_date_sent_id,
    ecd.campaign_id,
    p.id AS dimension_project_id,
    ((ecc.type)::text <> ALL (ARRAY[('EmailCampaigns::Campaigns::Manual'::character varying)::text, ('EmailCampaigns::Campaigns::ManualProjectParticipants'::character varying)::text])) AS automated,
    ecd.user_id AS dimension_user_id
   FROM ((public.email_campaigns_deliveries ecd
     JOIN public.email_campaigns_campaigns ecc ON ((ecc.id = ecd.campaign_id)))
     LEFT JOIN public.projects p ON ((p.id = ecc.context_id)));


--
-- Name: events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.events (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    project_id uuid,
    title_multiloc jsonb DEFAULT '{}'::jsonb,
    description_multiloc jsonb DEFAULT '{}'::jsonb,
    location_multiloc jsonb DEFAULT '{}'::json,
    start_at timestamp without time zone,
    end_at timestamp without time zone,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    location_point shared_extensions.geography(Point,4326),
    address_1 character varying,
    attendees_count integer DEFAULT 0 NOT NULL,
    address_2_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    online_link character varying,
    attend_button_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    using_url character varying,
    maximum_attendees integer
);


--
-- Name: analytics_fact_events; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.analytics_fact_events AS
 SELECT id,
    project_id AS dimension_project_id,
    (created_at)::date AS dimension_date_created_id,
    (start_at)::date AS dimension_date_start_id,
    (end_at)::date AS dimension_date_end_id
   FROM public.events;


--
-- Name: baskets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.baskets (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    submitted_at timestamp without time zone,
    user_id uuid,
    phase_id uuid,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL
);


--
-- Name: comments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.comments (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    author_id uuid,
    idea_id uuid,
    parent_id uuid,
    lft integer NOT NULL,
    rgt integer NOT NULL,
    body_multiloc jsonb DEFAULT '{}'::jsonb,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    likes_count integer DEFAULT 0 NOT NULL,
    dislikes_count integer DEFAULT 0 NOT NULL,
    publication_status character varying DEFAULT 'published'::character varying NOT NULL,
    body_updated_at timestamp without time zone,
    children_count integer DEFAULT 0 NOT NULL,
    author_hash character varying,
    anonymous boolean DEFAULT false NOT NULL,
    weglot_data jsonb DEFAULT '{}'::jsonb NOT NULL
);


--
-- Name: events_attendances; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.events_attendances (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    attendee_id uuid NOT NULL,
    event_id uuid NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: ideas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ideas (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    title_multiloc jsonb DEFAULT '{}'::jsonb,
    body_multiloc jsonb DEFAULT '{}'::jsonb,
    publication_status character varying,
    published_at timestamp without time zone,
    project_id uuid,
    author_id uuid,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    likes_count integer DEFAULT 0 NOT NULL,
    dislikes_count integer DEFAULT 0 NOT NULL,
    location_point shared_extensions.geography(Point,4326),
    location_description character varying,
    comments_count integer DEFAULT 0 NOT NULL,
    idea_status_id uuid,
    slug character varying,
    budget integer,
    baskets_count integer DEFAULT 0 NOT NULL,
    official_feedbacks_count integer DEFAULT 0 NOT NULL,
    assignee_id uuid,
    assigned_at timestamp without time zone,
    proposed_budget integer,
    custom_field_values jsonb DEFAULT '{}'::jsonb NOT NULL,
    creation_phase_id uuid,
    author_hash character varying,
    anonymous boolean DEFAULT false NOT NULL,
    internal_comments_count integer DEFAULT 0 NOT NULL,
    votes_count integer DEFAULT 0 NOT NULL,
    followers_count integer DEFAULT 0 NOT NULL,
    submitted_at timestamp(6) without time zone,
    manual_votes_amount integer,
    manual_votes_last_updated_by_id uuid,
    manual_votes_last_updated_at timestamp(6) without time zone,
    neutral_reactions_count integer DEFAULT 0 NOT NULL,
    weglot_data jsonb DEFAULT '{}'::jsonb NOT NULL,
    channel character varying DEFAULT 'online'::character varying NOT NULL,
    edited_by_manager_at timestamp(6) without time zone,
    deleted_at timestamp(6) without time zone,
    deleted_by_id uuid,
    sentiment character varying,
    language character varying,
    controversial boolean
);


--
-- Name: phases; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.phases (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    project_id uuid,
    title_multiloc jsonb DEFAULT '{}'::jsonb,
    description_multiloc jsonb DEFAULT '{}'::jsonb,
    start_at timestamp(6) without time zone,
    end_at timestamp(6) without time zone,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    participation_method character varying DEFAULT 'ideation'::character varying NOT NULL,
    submission_enabled boolean DEFAULT true,
    commenting_enabled boolean DEFAULT true,
    reacting_enabled boolean DEFAULT true NOT NULL,
    reacting_like_method character varying DEFAULT 'unlimited'::character varying NOT NULL,
    reacting_like_limited_max integer DEFAULT 10,
    survey_embed_url character varying,
    survey_service character varying,
    presentation_mode character varying DEFAULT 'card'::character varying,
    voting_max_total integer,
    poll_anonymous boolean DEFAULT false NOT NULL,
    reacting_dislike_enabled boolean DEFAULT false NOT NULL,
    ideas_count integer DEFAULT 0 NOT NULL,
    ideas_order character varying,
    input_term character varying DEFAULT 'idea'::character varying,
    voting_min_total integer DEFAULT 0,
    reacting_dislike_method character varying DEFAULT 'unlimited'::character varying NOT NULL,
    reacting_dislike_limited_max integer DEFAULT 10,
    allow_anonymous_participation boolean DEFAULT false NOT NULL,
    document_annotation_embed_url character varying,
    voting_method character varying,
    voting_max_votes_per_idea integer,
    voting_term_singular_multiloc jsonb DEFAULT '{}'::jsonb,
    voting_term_plural_multiloc jsonb DEFAULT '{}'::jsonb,
    baskets_count integer DEFAULT 0 NOT NULL,
    votes_count bigint DEFAULT 0 NOT NULL,
    native_survey_title_multiloc jsonb DEFAULT '{}'::jsonb,
    native_survey_button_multiloc jsonb DEFAULT '{}'::jsonb,
    expire_days_limit integer,
    reacting_threshold integer,
    autoshare_results_enabled boolean DEFAULT true NOT NULL,
    manual_votes_count integer DEFAULT 0 NOT NULL,
    manual_voters_amount integer,
    manual_voters_last_updated_by_id uuid,
    manual_voters_last_updated_at timestamp(6) without time zone,
    similarity_threshold_title double precision DEFAULT 0.3,
    similarity_threshold_body double precision DEFAULT 0.4,
    survey_popup_frequency integer,
    similarity_enabled boolean DEFAULT true NOT NULL,
    vote_term character varying DEFAULT 'vote'::character varying,
    voting_min_selected_options integer DEFAULT 1 NOT NULL,
    voting_filtering_enabled boolean DEFAULT false NOT NULL,
    prescreening_mode character varying,
    available_views character varying[] DEFAULT '{card}'::character varying[] NOT NULL,
    draft_description_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    placement_type character varying DEFAULT 'on_timeline'::character varying NOT NULL,
    allow_multiple_responses boolean DEFAULT false NOT NULL,
    reviewed_setup_cards jsonb DEFAULT '[]'::jsonb NOT NULL,
    channels jsonb DEFAULT '["paper", "spreadsheet", "email", "whatsapp", "audio", "sms"]'::jsonb NOT NULL
);


--
-- Name: polls_responses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.polls_responses (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    phase_id uuid NOT NULL,
    user_id uuid,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL
);


--
-- Name: reactions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reactions (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    reactable_id uuid,
    reactable_type character varying,
    user_id uuid,
    mode character varying NOT NULL,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL
);


--
-- Name: volunteering_causes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.volunteering_causes (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    phase_id uuid NOT NULL,
    title_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    description_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    volunteers_count integer DEFAULT 0 NOT NULL,
    image character varying,
    ordering integer NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: volunteering_volunteers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.volunteering_volunteers (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    cause_id uuid NOT NULL,
    user_id uuid NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: analytics_fact_participations; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.analytics_fact_participations AS
 SELECT i.id,
    i.author_id AS dimension_user_id,
    COALESCE((i.author_id)::text, (i.author_hash)::text, (i.id)::text) AS participant_id,
    i.project_id AS dimension_project_id,
        CASE
            WHEN ((ph.participation_method)::text = 'native_survey'::text) THEN survey.id
            ELSE idea.id
        END AS dimension_type_id,
    (i.created_at)::date AS dimension_date_created_id,
    (i.likes_count + i.dislikes_count) AS reactions_count,
    i.likes_count,
    i.dislikes_count
   FROM ((((public.ideas i
     LEFT JOIN public.projects pr ON ((pr.id = i.project_id)))
     LEFT JOIN public.phases ph ON ((ph.id = i.creation_phase_id)))
     JOIN public.analytics_dimension_types idea ON (((idea.name)::text = 'idea'::text)))
     LEFT JOIN public.analytics_dimension_types survey ON (((survey.name)::text = 'survey'::text)))
  WHERE (((i.publication_status)::text = 'published'::text) AND (i.deleted_at IS NULL))
UNION ALL
 SELECT c.id,
    c.author_id AS dimension_user_id,
    COALESCE((c.author_id)::text, (c.author_hash)::text, (c.id)::text) AS participant_id,
    i.project_id AS dimension_project_id,
    adt.id AS dimension_type_id,
    (c.created_at)::date AS dimension_date_created_id,
    (c.likes_count + c.dislikes_count) AS reactions_count,
    c.likes_count,
    c.dislikes_count
   FROM ((public.comments c
     JOIN public.analytics_dimension_types adt ON ((((adt.name)::text = 'comment'::text) AND ((adt.parent)::text = 'idea'::text))))
     LEFT JOIN public.ideas i ON ((c.idea_id = i.id)))
  WHERE (i.deleted_at IS NULL)
UNION ALL
 SELECT r.id,
    r.user_id AS dimension_user_id,
    COALESCE((r.user_id)::text, (r.id)::text) AS participant_id,
    COALESCE(i.project_id, ic.project_id) AS dimension_project_id,
    adt.id AS dimension_type_id,
    (r.created_at)::date AS dimension_date_created_id,
    1 AS reactions_count,
        CASE
            WHEN ((r.mode)::text = 'up'::text) THEN 1
            ELSE 0
        END AS likes_count,
        CASE
            WHEN ((r.mode)::text = 'down'::text) THEN 1
            ELSE 0
        END AS dislikes_count
   FROM ((((public.reactions r
     JOIN public.analytics_dimension_types adt ON ((((adt.name)::text = 'reaction'::text) AND ((adt.parent)::text = lower((r.reactable_type)::text)))))
     LEFT JOIN public.ideas i ON ((i.id = r.reactable_id)))
     LEFT JOIN public.comments c ON ((c.id = r.reactable_id)))
     LEFT JOIN public.ideas ic ON ((ic.id = c.idea_id)))
  WHERE ((i.deleted_at IS NULL) AND (ic.deleted_at IS NULL))
UNION ALL
 SELECT pr.id,
    pr.user_id AS dimension_user_id,
    COALESCE((pr.user_id)::text, (pr.id)::text) AS participant_id,
    p.project_id AS dimension_project_id,
    adt.id AS dimension_type_id,
    (pr.created_at)::date AS dimension_date_created_id,
    0 AS reactions_count,
    0 AS likes_count,
    0 AS dislikes_count
   FROM ((public.polls_responses pr
     LEFT JOIN public.phases p ON ((p.id = pr.phase_id)))
     JOIN public.analytics_dimension_types adt ON (((adt.name)::text = 'poll'::text)))
UNION ALL
 SELECT vv.id,
    vv.user_id AS dimension_user_id,
    COALESCE((vv.user_id)::text, (vv.id)::text) AS participant_id,
    p.project_id AS dimension_project_id,
    adt.id AS dimension_type_id,
    (vv.created_at)::date AS dimension_date_created_id,
    0 AS reactions_count,
    0 AS likes_count,
    0 AS dislikes_count
   FROM (((public.volunteering_volunteers vv
     LEFT JOIN public.volunteering_causes vc ON ((vc.id = vv.cause_id)))
     LEFT JOIN public.phases p ON ((p.id = vc.phase_id)))
     JOIN public.analytics_dimension_types adt ON (((adt.name)::text = 'volunteer'::text)))
UNION ALL
 SELECT b.id,
    b.user_id AS dimension_user_id,
    COALESCE((b.user_id)::text, (b.id)::text) AS participant_id,
    p.project_id AS dimension_project_id,
    adt.id AS dimension_type_id,
    (b.created_at)::date AS dimension_date_created_id,
    0 AS reactions_count,
    0 AS likes_count,
    0 AS dislikes_count
   FROM ((public.baskets b
     LEFT JOIN public.phases p ON ((p.id = b.phase_id)))
     JOIN public.analytics_dimension_types adt ON (((adt.name)::text = 'basket'::text)))
UNION ALL
 SELECT ea.id,
    ea.attendee_id AS dimension_user_id,
    (ea.attendee_id)::text AS participant_id,
    e.project_id AS dimension_project_id,
    adt.id AS dimension_type_id,
    (ea.created_at)::date AS dimension_date_created_id,
    0 AS reactions_count,
    0 AS likes_count,
    0 AS dislikes_count
   FROM ((public.events_attendances ea
     LEFT JOIN public.events e ON ((e.id = ea.event_id)))
     JOIN public.analytics_dimension_types adt ON (((adt.name)::text = 'event_attendance'::text)));


--
-- Name: analytics_fact_posts; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.analytics_fact_posts AS
 SELECT i.id,
    i.author_id AS user_id,
    i.project_id AS dimension_project_id,
    adt.id AS dimension_type_id,
    (i.created_at)::date AS dimension_date_created_id,
    (abf.feedback_first_date)::date AS dimension_date_first_feedback_id,
    i.idea_status_id AS dimension_status_id,
    (abf.feedback_first_date - i.created_at) AS feedback_time_taken,
    COALESCE(abf.feedback_official, 0) AS feedback_official,
    COALESCE(abf.feedback_status_change, 0) AS feedback_status_change,
        CASE
            WHEN (abf.feedback_first_date IS NULL) THEN 1
            ELSE 0
        END AS feedback_none,
    (i.likes_count + i.dislikes_count) AS reactions_count,
    i.likes_count,
    i.dislikes_count,
    i.publication_status
   FROM (((public.ideas i
     LEFT JOIN public.analytics_build_feedbacks abf ON ((abf.post_id = i.id)))
     LEFT JOIN public.phases creation_phase ON ((i.creation_phase_id = creation_phase.id)))
     JOIN public.analytics_dimension_types adt ON (((adt.name)::text =
        CASE
            WHEN (creation_phase.* IS NULL) THEN 'idea'::text
            WHEN ((creation_phase.participation_method)::text = 'proposals'::text) THEN 'proposal'::text
            ELSE NULL::text
        END)))
  WHERE (((creation_phase.* IS NULL) OR ((creation_phase.participation_method)::text = 'proposals'::text)) AND (i.deleted_at IS NULL));


--
-- Name: analytics_fact_project_statuses; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.analytics_fact_project_statuses AS
 WITH finished_statuses_for_timeline_projects AS (
         SELECT phases.project_id,
            max(phases.end_at) AS "timestamp"
           FROM public.phases
          GROUP BY phases.project_id
         HAVING (max(phases.end_at) < now())
        )
 SELECT ap.publication_id AS dimension_project_id,
    ap.publication_status AS status,
    (((ap.publication_status)::text = 'archived'::text) OR ((fsftp.project_id IS NOT NULL) AND ((ap.publication_status)::text <> 'draft'::text))) AS finished,
    COALESCE(fsftp."timestamp", ap.updated_at) AS "timestamp",
    COALESCE((fsftp."timestamp")::date, (ap.updated_at)::date) AS dimension_date_id
   FROM ((public.admin_publications ap
     LEFT JOIN public.projects p ON ((ap.publication_id = p.id)))
     LEFT JOIN finished_statuses_for_timeline_projects fsftp ON ((fsftp.project_id = ap.publication_id)))
  WHERE ((ap.publication_type)::text = 'Project'::text);


--
-- Name: invites; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.invites (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    token character varying NOT NULL,
    inviter_id uuid,
    invitee_id uuid NOT NULL,
    invite_text character varying,
    accepted_at timestamp without time zone,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    send_invite_email boolean DEFAULT true NOT NULL
);


--
-- Name: analytics_fact_registrations; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.analytics_fact_registrations AS
 SELECT u.id,
    u.id AS dimension_user_id,
    (u.registration_completed_at)::date AS dimension_date_registration_id,
    (i.created_at)::date AS dimension_date_invited_id,
    (i.accepted_at)::date AS dimension_date_accepted_id
   FROM (public.users u
     LEFT JOIN public.invites i ON ((i.invitee_id = u.id)));


--
-- Name: impact_tracking_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.impact_tracking_sessions (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    monthly_user_hash character varying NOT NULL,
    highest_role character varying,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    user_id uuid,
    referrer character varying,
    device_type character varying,
    browser_name character varying,
    os_name character varying
);


--
-- Name: analytics_fact_sessions; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.analytics_fact_sessions AS
 SELECT id,
    monthly_user_hash,
    (created_at)::date AS dimension_date_created_id,
    (updated_at)::date AS dimension_date_updated_id,
    user_id AS dimension_user_id
   FROM public.impact_tracking_sessions;


--
-- Name: analytics_fact_visits; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.analytics_fact_visits (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    visitor_id character varying NOT NULL,
    dimension_user_id uuid,
    dimension_referrer_type_id uuid NOT NULL,
    dimension_date_first_action_id date NOT NULL,
    dimension_date_last_action_id date NOT NULL,
    duration integer NOT NULL,
    pages_visited integer NOT NULL,
    returning_visitor boolean DEFAULT false NOT NULL,
    referrer_name character varying,
    referrer_url character varying,
    matomo_visit_id integer NOT NULL,
    matomo_last_action_time timestamp without time zone NOT NULL
);


--
-- Name: app_configurations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.app_configurations (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    name character varying,
    host character varying,
    logo character varying,
    favicon character varying,
    settings jsonb DEFAULT '{}'::jsonb,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    style jsonb DEFAULT '{}'::jsonb,
    platform_start_at timestamp(6) without time zone DEFAULT now() NOT NULL
);


--
-- Name: ar_internal_metadata; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ar_internal_metadata (
    key character varying NOT NULL,
    value character varying,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: areas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.areas (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    title_multiloc jsonb DEFAULT '{}'::jsonb,
    description_multiloc jsonb DEFAULT '{}'::jsonb,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    ordering integer,
    custom_field_option_id uuid,
    followers_count integer DEFAULT 0 NOT NULL,
    include_in_onboarding boolean DEFAULT false NOT NULL
);


--
-- Name: areas_projects; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.areas_projects (
    area_id uuid,
    project_id uuid,
    id uuid DEFAULT shared_extensions.uuid_generate_v4() NOT NULL
);


--
-- Name: areas_static_pages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.areas_static_pages (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    area_id uuid NOT NULL,
    static_page_id uuid NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: authoring_assistance_responses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.authoring_assistance_responses (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    idea_id uuid NOT NULL,
    prompt_response jsonb DEFAULT '{}'::jsonb NOT NULL,
    custom_free_prompt character varying,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: baskets_ideas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.baskets_ideas (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    basket_id uuid,
    idea_id uuid,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    votes integer DEFAULT 1 NOT NULL
);


--
-- Name: claim_tokens; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.claim_tokens (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    token character varying NOT NULL,
    item_type character varying NOT NULL,
    item_id uuid NOT NULL,
    expires_at timestamp(6) without time zone NOT NULL,
    pending_claimer_id uuid,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: common_passwords; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.common_passwords (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    password character varying
);


--
-- Name: confirmations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.confirmations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    type character varying NOT NULL,
    code character varying,
    code_retry_count integer DEFAULT 0 NOT NULL,
    code_reset_count integer DEFAULT 0 NOT NULL,
    code_sent_at timestamp(6) without time zone,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: content_builder_custom_block_versions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.content_builder_custom_block_versions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    custom_block_id uuid NOT NULL,
    number integer NOT NULL,
    sdk_version character varying DEFAULT 'v1'::character varying NOT NULL,
    source text NOT NULL,
    bundle text NOT NULL,
    manifest jsonb DEFAULT '{}'::jsonb NOT NULL,
    messages jsonb DEFAULT '{}'::jsonb NOT NULL,
    toolchain jsonb DEFAULT '{}'::jsonb NOT NULL,
    run_id uuid,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: content_builder_custom_blocks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.content_builder_custom_blocks (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    status character varying DEFAULT 'draft'::character varying NOT NULL,
    created_by_id uuid,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: content_builder_layout_images; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.content_builder_layout_images (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    image character varying,
    code character varying,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: content_builder_layouts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.content_builder_layouts (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    content_buildable_type character varying,
    content_buildable_id uuid,
    code character varying NOT NULL,
    enabled boolean DEFAULT false NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    craftjs_json jsonb DEFAULT '{}'::jsonb NOT NULL
);


--
-- Name: content_builder_query_snapshots; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.content_builder_query_snapshots (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    layout_id uuid NOT NULL,
    query_hash character varying NOT NULL,
    sql text NOT NULL,
    data jsonb DEFAULT '{}'::jsonb NOT NULL,
    executed_at timestamp(6) without time zone NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: cosponsorships; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cosponsorships (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    status character varying DEFAULT 'pending'::character varying NOT NULL,
    user_id uuid NOT NULL,
    idea_id uuid NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: custom_field_answers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.custom_field_answers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    answerable_type character varying NOT NULL,
    answerable_id uuid NOT NULL,
    custom_field_id uuid NOT NULL,
    key character varying NOT NULL,
    value jsonb NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: custom_field_bins; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.custom_field_bins (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    type character varying NOT NULL,
    custom_field_id uuid,
    custom_field_option_id uuid,
    "values" jsonb,
    range int4range,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: custom_field_matrix_statements; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.custom_field_matrix_statements (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    custom_field_id uuid NOT NULL,
    title_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    key character varying NOT NULL,
    ordering integer NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: custom_field_option_images; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.custom_field_option_images (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    custom_field_option_id uuid,
    image character varying,
    ordering integer DEFAULT 0,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: custom_field_options; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.custom_field_options (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    custom_field_id uuid,
    key character varying,
    title_multiloc jsonb DEFAULT '{}'::jsonb,
    ordering integer,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    other boolean DEFAULT false NOT NULL
);


--
-- Name: custom_fields; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.custom_fields (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    resource_type character varying,
    key character varying,
    input_type character varying,
    title_multiloc jsonb DEFAULT '{}'::jsonb,
    description_multiloc jsonb DEFAULT '{}'::jsonb,
    required boolean DEFAULT false,
    ordering integer,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    enabled boolean DEFAULT true NOT NULL,
    code character varying,
    resource_id uuid,
    hidden boolean DEFAULT false NOT NULL,
    maximum integer,
    logic jsonb DEFAULT '{}'::jsonb NOT NULL,
    select_count_enabled boolean DEFAULT false NOT NULL,
    maximum_select_count integer,
    minimum_select_count integer,
    random_option_ordering boolean DEFAULT false NOT NULL,
    page_layout character varying,
    linear_scale_label_1_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    linear_scale_label_2_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    linear_scale_label_3_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    linear_scale_label_4_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    linear_scale_label_5_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    linear_scale_label_6_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    linear_scale_label_7_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    dropdown_layout boolean DEFAULT false NOT NULL,
    linear_scale_label_8_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    linear_scale_label_9_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    linear_scale_label_10_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    linear_scale_label_11_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    ask_follow_up boolean DEFAULT false NOT NULL,
    page_button_label_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    page_button_link character varying,
    question_category character varying,
    include_in_printed_form boolean DEFAULT true NOT NULL,
    min_characters integer,
    max_characters integer,
    answers_visible_to character varying DEFAULT 'moderators'::character varying NOT NULL,
    show_as_filter boolean DEFAULT false NOT NULL
);


--
-- Name: custom_forms; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.custom_forms (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    participation_context_id uuid NOT NULL,
    participation_context_type character varying NOT NULL,
    fields_last_updated_at timestamp(6) without time zone DEFAULT now() NOT NULL,
    print_start_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    print_end_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    print_personal_data_fields boolean DEFAULT false NOT NULL
);


--
-- Name: default_input_topics; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.default_input_topics (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    description_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    icon character varying,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    parent_id uuid,
    lft integer,
    rgt integer,
    depth integer DEFAULT 0,
    children_count integer DEFAULT 0
);


--
-- Name: email_bans; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.email_bans (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    normalized_email_hash character varying NOT NULL,
    reason text,
    banned_by_id uuid,
    created_at timestamp(6) without time zone NOT NULL
);


--
-- Name: email_campaigns_campaign_email_commands; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.email_campaigns_campaign_email_commands (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    campaign character varying,
    recipient_id uuid,
    commanded_at timestamp without time zone,
    tracked_content jsonb,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL
);


--
-- Name: email_campaigns_campaigns_groups; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.email_campaigns_campaigns_groups (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    campaign_id uuid,
    group_id uuid,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL
);


--
-- Name: email_campaigns_consents; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.email_campaigns_consents (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    campaign_type character varying NOT NULL,
    user_id uuid NOT NULL,
    consented boolean NOT NULL,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL
);


--
-- Name: email_campaigns_examples; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.email_campaigns_examples (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    mail_body_html character varying NOT NULL,
    locale character varying NOT NULL,
    subject character varying NOT NULL,
    recipient_id uuid,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    campaign_id uuid
);


--
-- Name: email_campaigns_unsubscription_tokens; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.email_campaigns_unsubscription_tokens (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    token character varying NOT NULL,
    user_id uuid NOT NULL
);


--
-- Name: embeddings_similarities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.embeddings_similarities (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    embedding shared_extensions.vector(1024) NOT NULL,
    embeddable_type character varying NOT NULL,
    embeddable_id uuid NOT NULL,
    embedded_attributes character varying,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: event_files; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.event_files (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    event_id uuid,
    file character varying,
    ordering integer,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    name character varying,
    migrated_file_id uuid,
    migration_skipped_reason character varying
);


--
-- Name: COLUMN event_files.migrated_file_id; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.event_files.migrated_file_id IS 'References the Files::File record after migration to new file system';


--
-- Name: event_images; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.event_images (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    event_id uuid,
    image character varying,
    ordering integer,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    alt_text_multiloc jsonb DEFAULT '{}'::jsonb
);


--
-- Name: experiments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.experiments (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    name character varying NOT NULL,
    treatment character varying NOT NULL,
    action character varying NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: export_result_files; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.export_result_files (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    jobs_tracker_id uuid NOT NULL,
    name character varying NOT NULL,
    content character varying,
    expires_at timestamp(6) without time zone NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: file_attachments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.file_attachments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    file_id uuid NOT NULL,
    attachable_type character varying NOT NULL,
    attachable_id uuid NOT NULL,
    "position" integer,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: files; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.files (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying,
    content character varying,
    uploader_id uuid,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    size integer,
    mime_type character varying,
    category character varying DEFAULT 'other'::character varying NOT NULL,
    description_multiloc jsonb DEFAULT '{}'::jsonb,
    tsvector tsvector GENERATED ALWAYS AS ((setweight(to_tsvector('simple'::regconfig, (COALESCE(name, ''::character varying))::text), 'A'::"char") || setweight(to_tsvector('simple'::regconfig, COALESCE((description_multiloc)::text, ''::text)), 'B'::"char"))) STORED,
    ai_processing_allowed boolean DEFAULT false NOT NULL
);


--
-- Name: COLUMN files.uploader_id; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.files.uploader_id IS 'the user who uploaded the file';


--
-- Name: COLUMN files.size; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.files.size IS 'in bytes';


--
-- Name: COLUMN files.ai_processing_allowed; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.files.ai_processing_allowed IS 'whether consent was given to process the file with AI';


--
-- Name: files_previews; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.files_previews (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    content character varying,
    file_id uuid NOT NULL,
    status character varying DEFAULT 'pending'::character varying,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: files_projects; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.files_projects (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    file_id uuid NOT NULL,
    project_id uuid NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: files_transcripts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.files_transcripts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    file_id uuid NOT NULL,
    status character varying DEFAULT 'pending'::character varying NOT NULL,
    assemblyai_id character varying,
    assemblyai_transcript jsonb,
    error_message character varying,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: flag_inappropriate_content_inappropriate_content_flags; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.flag_inappropriate_content_inappropriate_content_flags (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    flaggable_id uuid NOT NULL,
    flaggable_type character varying NOT NULL,
    deleted_at timestamp without time zone,
    toxicity_label character varying,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    ai_reason character varying
);


--
-- Name: followers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.followers (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    followable_type character varying NOT NULL,
    followable_id uuid NOT NULL,
    user_id uuid NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: form_logic_condition_options; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.form_logic_condition_options (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    condition_id uuid NOT NULL,
    option_id uuid NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: form_logic_conditions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.form_logic_conditions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    rule_id uuid NOT NULL,
    "position" integer NOT NULL,
    operator character varying NOT NULL,
    source_field_id uuid NOT NULL,
    value jsonb,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    CONSTRAINT form_logic_conditions_operator CHECK (((operator)::text = ANY ((ARRAY['present'::character varying, 'absent'::character varying, 'eq'::character varying, 'one_of'::character varying, 'none_of'::character varying, 'contains_any'::character varying, 'contains_all'::character varying, 'contains_other_than'::character varying, 'gt'::character varying, 'gte'::character varying, 'lt'::character varying, 'lte'::character varying])::text[])))
);


--
-- Name: form_logic_rules; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.form_logic_rules (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    form_id uuid NOT NULL,
    page_id uuid,
    field_id uuid,
    action character varying NOT NULL,
    "position" integer NOT NULL,
    match character varying DEFAULT 'all'::character varying NOT NULL,
    target_page_id uuid,
    target_end boolean DEFAULT false NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    CONSTRAINT form_logic_rules_action CHECK (((action)::text = ANY ((ARRAY['jump'::character varying, 'display'::character varying, 'required_if'::character varying])::text[]))),
    CONSTRAINT form_logic_rules_match CHECK (((match)::text = ANY ((ARRAY['all'::character varying, 'any'::character varying])::text[]))),
    CONSTRAINT form_logic_rules_owner CHECK (((((action)::text = 'jump'::text) AND (page_id IS NOT NULL) AND (field_id IS NULL)) OR (((action)::text <> 'jump'::text) AND (field_id IS NOT NULL) AND (page_id IS NULL)))),
    CONSTRAINT form_logic_rules_target CHECK (((((action)::text = 'jump'::text) AND ((target_page_id IS NOT NULL) <> target_end)) OR (((action)::text <> 'jump'::text) AND (target_page_id IS NULL) AND (NOT target_end))))
);


--
-- Name: global_topics; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.global_topics (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    title_multiloc jsonb DEFAULT '{}'::jsonb,
    description_multiloc jsonb DEFAULT '{}'::jsonb,
    icon character varying,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    ordering integer,
    followers_count integer DEFAULT 0 NOT NULL,
    include_in_onboarding boolean DEFAULT false NOT NULL
);


--
-- Name: groups; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.groups (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    title_multiloc jsonb DEFAULT '{}'::jsonb,
    slug character varying,
    memberships_count integer DEFAULT 0 NOT NULL,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    membership_type character varying,
    rules jsonb DEFAULT '[]'::jsonb
);


--
-- Name: groups_permissions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.groups_permissions (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    permission_id uuid NOT NULL,
    group_id uuid NOT NULL,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL
);


--
-- Name: groups_projects; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.groups_projects (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    group_id uuid,
    project_id uuid,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL
);


--
-- Name: id_id_card_lookup_id_cards; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.id_id_card_lookup_id_cards (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    hashed_card_id character varying
);


--
-- Name: idea_answer_edits; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.idea_answer_edits (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    idea_id uuid NOT NULL,
    user_id uuid,
    answer_changes jsonb DEFAULT '[]'::jsonb NOT NULL,
    reason text,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: idea_exposures; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.idea_exposures (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid,
    idea_id uuid NOT NULL,
    phase_id uuid NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    visitor_hash character varying
);


--
-- Name: COLUMN idea_exposures.phase_id; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.idea_exposures.phase_id IS 'This is the phase during which the idea is exposed to the user, stored redundantly for faster querying.';


--
-- Name: idea_files; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.idea_files (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    idea_id uuid,
    file character varying,
    ordering integer,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    name character varying,
    migrated_file_id uuid,
    migration_skipped_reason character varying
);


--
-- Name: COLUMN idea_files.migrated_file_id; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.idea_files.migrated_file_id IS 'References the Files::File record after migration to new file system';


--
-- Name: idea_images; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.idea_images (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    idea_id uuid,
    image character varying,
    ordering integer,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL
);


--
-- Name: idea_import_files; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.idea_import_files (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    project_id uuid,
    file character varying,
    name character varying,
    import_type character varying,
    num_pages integer DEFAULT 0,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    parent_id uuid,
    parsed_value jsonb DEFAULT '{}'::jsonb
);


--
-- Name: idea_imports; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.idea_imports (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    idea_id uuid,
    import_user_id uuid,
    file_id uuid,
    user_created boolean DEFAULT false,
    approved_at timestamp without time zone,
    page_range text[] DEFAULT '{}'::text[],
    locale character varying,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    user_consent boolean DEFAULT false NOT NULL,
    content_changes jsonb DEFAULT '{}'::jsonb,
    extra_info jsonb DEFAULT '{}'::jsonb
);


--
-- Name: idea_relations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.idea_relations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    idea_id uuid NOT NULL,
    related_idea_id uuid NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: idea_spam_checks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.idea_spam_checks (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    idea_id uuid NOT NULL,
    text_digest character varying,
    answers_digest character varying,
    reasons character varying[] DEFAULT '{}'::character varying[] NOT NULL,
    dismissed_reasons character varying[] DEFAULT '{}'::character varying[] NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: idea_trending_infos; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.idea_trending_infos AS
 SELECT ideas.id AS idea_id,
    GREATEST(comments_at.last_comment_at, likes_at.last_liked_at, ideas.published_at) AS last_activity_at,
    to_timestamp(round((((GREATEST(((comments_at.comments_count)::double precision * comments_at.mean_comment_at), (0)::double precision) + GREATEST(((likes_at.likes_count)::double precision * likes_at.mean_liked_at), (0)::double precision)) + date_part('epoch'::text, ideas.published_at)) / (((GREATEST((comments_at.comments_count)::numeric, 0.0) + GREATEST((likes_at.likes_count)::numeric, 0.0)) + 1.0))::double precision))) AS mean_activity_at
   FROM ((public.ideas
     FULL JOIN ( SELECT comments.idea_id,
            max(comments.created_at) AS last_comment_at,
            avg(date_part('epoch'::text, comments.created_at)) AS mean_comment_at,
            count(comments.idea_id) AS comments_count
           FROM public.comments
          GROUP BY comments.idea_id) comments_at ON ((ideas.id = comments_at.idea_id)))
     FULL JOIN ( SELECT reactions.reactable_id,
            max(reactions.created_at) AS last_liked_at,
            avg(date_part('epoch'::text, reactions.created_at)) AS mean_liked_at,
            count(reactions.reactable_id) AS likes_count
           FROM public.reactions
          WHERE (((reactions.mode)::text = 'up'::text) AND ((reactions.reactable_type)::text = 'Idea'::text))
          GROUP BY reactions.reactable_id) likes_at ON ((ideas.id = likes_at.reactable_id)));


--
-- Name: ideas_input_topics; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ideas_input_topics (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    idea_id uuid NOT NULL,
    input_topic_id uuid NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    auto_tagging_method character varying,
    source character varying DEFAULT 'manager'::character varying NOT NULL
);


--
-- Name: ideas_phases; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ideas_phases (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    idea_id uuid,
    phase_id uuid,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    baskets_count integer DEFAULT 0 NOT NULL,
    votes_count integer DEFAULT 0 NOT NULL
);


--
-- Name: identities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.identities (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    provider character varying,
    uid character varying,
    auth_hash jsonb DEFAULT '{}'::jsonb,
    user_id uuid,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL
);


--
-- Name: impact_tracking_pageviews; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.impact_tracking_pageviews (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    session_id uuid NOT NULL,
    path character varying NOT NULL,
    project_id uuid,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: impact_tracking_salts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.impact_tracking_salts (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    salt character varying,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: input_review_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.input_review_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    phase_id uuid NOT NULL,
    channel character varying NOT NULL,
    kind character varying NOT NULL,
    raw_text text,
    from_label character varying,
    received_at timestamp(6) without time zone NOT NULL,
    status character varying DEFAULT 'pending'::character varying NOT NULL,
    reject_reason character varying,
    reject_note text,
    ai_status character varying DEFAULT 'pending'::character varying NOT NULL,
    ai_result jsonb DEFAULT '{}'::jsonb NOT NULL,
    input_ids uuid[] DEFAULT '{}'::uuid[] NOT NULL,
    reviewed_at timestamp(6) without time zone,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    decisions jsonb DEFAULT '{}'::jsonb NOT NULL
);


--
-- Name: input_topics; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.input_topics (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    project_id uuid NOT NULL,
    title_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    description_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    icon character varying,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    parent_id uuid,
    lft integer,
    rgt integer,
    depth integer DEFAULT 0,
    children_count integer DEFAULT 0,
    internal boolean DEFAULT false NOT NULL
);


--
-- Name: internal_comments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.internal_comments (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    author_id uuid,
    idea_id uuid,
    parent_id uuid,
    lft integer NOT NULL,
    rgt integer NOT NULL,
    body text NOT NULL,
    publication_status character varying DEFAULT 'published'::character varying NOT NULL,
    body_updated_at timestamp without time zone,
    children_count integer DEFAULT 0 NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: invites_imports; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.invites_imports (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    job_type character varying,
    result jsonb DEFAULT '{}'::jsonb,
    completed_at timestamp(6) without time zone,
    importer_id uuid,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: jobs_trackers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.jobs_trackers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    root_job_id bigint NOT NULL,
    root_job_type character varying NOT NULL,
    progress integer DEFAULT 0 NOT NULL,
    total integer,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    owner_id uuid,
    completed_at timestamp(6) without time zone,
    context_type character varying,
    context_id uuid,
    project_id uuid,
    error_count integer DEFAULT 0 NOT NULL
);


--
-- Name: machine_translations_machine_translations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.machine_translations_machine_translations (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    translatable_id uuid NOT NULL,
    translatable_type character varying NOT NULL,
    attribute_name character varying NOT NULL,
    locale_to character varying NOT NULL,
    translation character varying NOT NULL,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL
);


--
-- Name: maps_layers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.maps_layers (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    map_config_id uuid NOT NULL,
    title_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    ordering integer NOT NULL,
    geojson jsonb DEFAULT '{}'::jsonb NOT NULL,
    default_enabled boolean DEFAULT true NOT NULL,
    marker_svg_url character varying,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    type character varying,
    layer_url character varying
);


--
-- Name: maps_map_configs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.maps_map_configs (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    center shared_extensions.geography(Point,4326),
    zoom_level numeric(4,2),
    tile_provider character varying,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    esri_web_map_id character varying,
    esri_base_map_id character varying,
    mappable_type character varying,
    mappable_id uuid
);


--
-- Name: memberships; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.memberships (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    group_id uuid,
    user_id uuid,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL
);


--
-- Name: moderation_moderation_statuses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.moderation_moderation_statuses (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    moderatable_id uuid,
    moderatable_type character varying,
    status character varying,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL
);


--
-- Name: moderation_moderations; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.moderation_moderations AS
 SELECT ideas.id,
    'Idea'::text AS moderatable_type,
    NULL::text AS post_type,
    NULL::uuid AS post_id,
    NULL::character varying AS post_slug,
    NULL::jsonb AS post_title_multiloc,
    projects.id AS project_id,
    projects.slug AS project_slug,
    projects.title_multiloc AS project_title_multiloc,
    ideas.title_multiloc AS content_title_multiloc,
    ideas.body_multiloc AS content_body_multiloc,
    ideas.slug AS content_slug,
    ideas.published_at AS created_at,
    moderation_moderation_statuses.status AS moderation_status
   FROM ((public.ideas
     LEFT JOIN public.moderation_moderation_statuses ON ((moderation_moderation_statuses.moderatable_id = ideas.id)))
     LEFT JOIN public.projects ON ((projects.id = ideas.project_id)))
  WHERE (ideas.deleted_at IS NULL)
UNION ALL
 SELECT comments.id,
    'Comment'::text AS moderatable_type,
    'Idea'::text AS post_type,
    ideas.id AS post_id,
    ideas.slug AS post_slug,
    ideas.title_multiloc AS post_title_multiloc,
    projects.id AS project_id,
    projects.slug AS project_slug,
    projects.title_multiloc AS project_title_multiloc,
    NULL::jsonb AS content_title_multiloc,
    comments.body_multiloc AS content_body_multiloc,
    NULL::character varying AS content_slug,
    comments.created_at,
    moderation_moderation_statuses.status AS moderation_status
   FROM (((public.comments
     LEFT JOIN public.moderation_moderation_statuses ON ((moderation_moderation_statuses.moderatable_id = comments.id)))
     LEFT JOIN public.ideas ON ((ideas.id = comments.idea_id)))
     LEFT JOIN public.projects ON ((projects.id = ideas.project_id)))
  WHERE (ideas.deleted_at IS NULL);


--
-- Name: nav_bar_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.nav_bar_items (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    code character varying NOT NULL,
    ordering integer,
    title_multiloc jsonb,
    static_page_id uuid,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    project_id uuid,
    project_folder_id uuid,
    parent_id uuid
);


--
-- Name: notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notifications (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    type character varying,
    read_at timestamp without time zone,
    recipient_id uuid,
    idea_id uuid,
    comment_id uuid,
    project_id uuid,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    initiating_user_id uuid,
    spam_report_id uuid,
    invite_id uuid,
    reason_code character varying,
    other_reason character varying,
    idea_status_id uuid,
    official_feedback_id uuid,
    phase_id uuid,
    project_folder_id uuid,
    inappropriate_content_flag_id uuid,
    internal_comment_id uuid,
    basket_id uuid,
    cosponsorship_id uuid,
    project_review_id uuid,
    space_id uuid,
    report_id uuid
);


--
-- Name: oauth_access_grants; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.oauth_access_grants (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    resource_owner_id uuid NOT NULL,
    application_id uuid NOT NULL,
    token character varying NOT NULL,
    expires_in integer NOT NULL,
    redirect_uri text NOT NULL,
    scopes character varying DEFAULT ''::character varying NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    revoked_at timestamp(6) without time zone,
    code_challenge character varying,
    code_challenge_method character varying
);


--
-- Name: oauth_access_tokens; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.oauth_access_tokens (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    resource_owner_id uuid,
    application_id uuid NOT NULL,
    token text NOT NULL,
    refresh_token character varying,
    expires_in integer,
    scopes character varying,
    created_at timestamp(6) without time zone NOT NULL,
    revoked_at timestamp(6) without time zone
);


--
-- Name: oauth_applications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.oauth_applications (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying NOT NULL,
    uid character varying NOT NULL,
    secret character varying,
    redirect_uri text NOT NULL,
    scopes character varying DEFAULT ''::character varying NOT NULL,
    confidential boolean DEFAULT true NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    owner_id bigint,
    owner_type character varying
);


--
-- Name: onboarding_campaign_dismissals; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.onboarding_campaign_dismissals (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    user_id uuid,
    campaign_name character varying NOT NULL,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL
);


--
-- Name: participation_locations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.participation_locations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    trackable_type character varying NOT NULL,
    trackable_id uuid NOT NULL,
    country_code character varying(2),
    country_name character varying,
    city character varying,
    region character varying,
    latitude numeric(9,6),
    longitude numeric(9,6),
    asn integer,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: permissions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.permissions (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    action character varying NOT NULL,
    permitted_by character varying NOT NULL,
    permission_scope_id uuid,
    permission_scope_type character varying,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    verification_expiry integer,
    access_denied_explanation_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    everyone_tracking_enabled boolean DEFAULT false NOT NULL,
    user_fields_in_form boolean DEFAULT false NOT NULL,
    user_data_collection character varying DEFAULT 'all_data'::character varying NOT NULL,
    require_confirmed_email boolean DEFAULT true NOT NULL,
    confirmed_email_expiry integer,
    require_name boolean DEFAULT true NOT NULL,
    require_password boolean DEFAULT true NOT NULL,
    require_verification boolean DEFAULT false NOT NULL,
    require_confirmed_phone_number boolean DEFAULT false NOT NULL,
    confirmed_phone_number_expiry integer,
    custom_fields_behavior character varying DEFAULT 'global'::character varying NOT NULL
);


--
-- Name: permissions_custom_fields; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.permissions_custom_fields (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    permission_id uuid NOT NULL,
    custom_field_id uuid NOT NULL,
    required boolean DEFAULT true NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    ordering integer DEFAULT 0
);


--
-- Name: phase_files; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.phase_files (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    phase_id uuid,
    file character varying,
    ordering integer,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    name character varying,
    migrated_file_id uuid,
    migration_skipped_reason character varying
);


--
-- Name: COLUMN phase_files.migrated_file_id; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.phase_files.migrated_file_id IS 'References the Files::File record after migration to new file system';


--
-- Name: polls_options; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.polls_options (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    question_id uuid,
    title_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    ordering integer,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL
);


--
-- Name: polls_questions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.polls_questions (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    phase_id uuid NOT NULL,
    title_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    ordering integer,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    question_type character varying DEFAULT 'single_option'::character varying NOT NULL,
    max_options integer
);


--
-- Name: polls_response_options; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.polls_response_options (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    response_id uuid,
    option_id uuid,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL
);


--
-- Name: project_files; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.project_files (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    project_id uuid,
    file character varying,
    ordering integer,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    name character varying,
    migrated_file_id uuid,
    migration_skipped_reason character varying
);


--
-- Name: COLUMN project_files.migrated_file_id; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.project_files.migrated_file_id IS 'References the Files::File record after migration to new file system';


--
-- Name: project_folders_files; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.project_folders_files (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    project_folder_id uuid,
    file character varying,
    name character varying,
    ordering integer,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    migrated_file_id uuid,
    migration_skipped_reason character varying
);


--
-- Name: COLUMN project_folders_files.migrated_file_id; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.project_folders_files.migrated_file_id IS 'References the Files::File record after migration to new file system';


--
-- Name: project_folders_folders; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.project_folders_folders (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    title_multiloc jsonb,
    description_preview_multiloc jsonb,
    header_bg character varying,
    slug character varying,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    followers_count integer DEFAULT 0 NOT NULL,
    header_bg_alt_text_multiloc jsonb DEFAULT '{}'::jsonb,
    space_id uuid
);


--
-- Name: project_folders_images; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.project_folders_images (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    project_folder_id uuid,
    image character varying,
    ordering integer,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    alt_text_multiloc jsonb DEFAULT '{}'::jsonb
);


--
-- Name: project_images; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.project_images (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    project_id uuid,
    image character varying,
    ordering integer,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    alt_text_multiloc jsonb DEFAULT '{}'::jsonb
);


--
-- Name: project_imports; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.project_imports (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    project_id uuid,
    import_user_id uuid,
    import_id uuid,
    log character varying[] DEFAULT '{}'::character varying[],
    locale character varying,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    import_type character varying
);


--
-- Name: project_reviews; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.project_reviews (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    project_id uuid NOT NULL,
    requester_id uuid,
    reviewer_id uuid,
    approved_at timestamp(6) without time zone,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: projects_global_topics; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.projects_global_topics (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    global_topic_id uuid NOT NULL,
    project_id uuid NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: public_api_api_clients; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.public_api_api_clients (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    name character varying,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    last_used_at timestamp(6) without time zone,
    secret_digest character varying NOT NULL,
    secret_postfix character varying NOT NULL,
    last_user_agent character varying
);


--
-- Name: pulse_checks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pulse_checks (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    key character varying NOT NULL,
    subject_type character varying,
    subject_id uuid,
    status character varying DEFAULT 'pending'::character varying NOT NULL,
    shown_at timestamp(6) without time zone,
    responded_at timestamp(6) without time zone,
    score integer,
    comment text,
    trigger character varying,
    admin_area character varying,
    ui_version character varying,
    staff boolean DEFAULT false NOT NULL,
    role character varying,
    locale character varying,
    days_since_last_active integer,
    project_origin character varying,
    previously_shown_count integer,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: que_jobs_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.que_jobs_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: que_jobs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.que_jobs_id_seq OWNED BY public.que_jobs.id;


--
-- Name: que_lockers; Type: TABLE; Schema: public; Owner: -
--

CREATE UNLOGGED TABLE public.que_lockers (
    pid integer NOT NULL,
    worker_count integer NOT NULL,
    worker_priorities integer[] NOT NULL,
    ruby_pid integer NOT NULL,
    ruby_hostname text NOT NULL,
    queues text[] NOT NULL,
    listening boolean NOT NULL,
    job_schema_version integer DEFAULT 1,
    CONSTRAINT valid_queues CHECK (((array_ndims(queues) = 1) AND (array_length(queues, 1) IS NOT NULL))),
    CONSTRAINT valid_worker_priorities CHECK (((array_ndims(worker_priorities) = 1) AND (array_length(worker_priorities, 1) IS NOT NULL)))
);


--
-- Name: que_values; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.que_values (
    key text NOT NULL,
    value jsonb DEFAULT '{}'::jsonb NOT NULL,
    CONSTRAINT valid_value CHECK ((jsonb_typeof(value) = 'object'::text))
)
WITH (fillfactor='90');


--
-- Name: report_builder_published_graph_data_units; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.report_builder_published_graph_data_units (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    report_id uuid NOT NULL,
    graph_id character varying NOT NULL,
    data jsonb NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: report_builder_reports; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.report_builder_reports (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    name character varying,
    owner_id uuid,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    phase_id uuid,
    visible boolean DEFAULT false NOT NULL,
    name_tsvector tsvector GENERATED ALWAYS AS (to_tsvector('simple'::regconfig, (name)::text)) STORED,
    year integer,
    quarter integer,
    community_monitor boolean DEFAULT false NOT NULL,
    project_id uuid
);


--
-- Name: reporting_analysis_heatmap_cells; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.reporting_analysis_heatmap_cells AS
 SELECT c.id,
    c.analysis_id,
    COALESCE(a.project_id, ph.project_id) AS project_id,
    a.phase_id,
    c.unit,
        CASE
            WHEN (rt.id IS NOT NULL) THEN 'tag'::text
            WHEN ((rq.resource_type)::text = 'User'::text) THEN 'registration_question'::text
            ELSE 'form_question'::text
        END AS row_kind,
    rt.id AS row_tag_id,
    rt.name AS row_tag_label,
    rq.id AS row_question_id,
    COALESCE(NULLIF((rq.title_multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
           FROM public.app_configurations ac
         LIMIT 1)), ''::text), ( SELECT t.value
           FROM jsonb_each_text(rq.title_multiloc) t(key, value)
          WHERE (t.value <> ''::text)
          ORDER BY t.key
         LIMIT 1)) AS row_question_label,
        CASE
            WHEN (rb.id IS NULL) THEN NULL::text
            WHEN ((rb.type)::text = 'CustomFieldBins::OptionBin'::text) THEN COALESCE(NULLIF((ro.title_multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
               FROM public.app_configurations ac
             LIMIT 1)), ''::text), ( SELECT t.value
               FROM jsonb_each_text(ro.title_multiloc) t(key, value)
              WHERE (t.value <> ''::text)
              ORDER BY t.key
             LIMIT 1))
            WHEN ((rb.type)::text = 'CustomFieldBins::ValueBin'::text) THEN ( SELECT string_agg(v.value, ', '::text) AS string_agg
               FROM jsonb_array_elements_text(rb."values") v(value))
            WHEN (lower(rb.range) IS NULL) THEN (upper(rb.range) || ' or less'::text)
            WHEN (upper(rb.range) IS NULL) THEN (lower(rb.range) || ' or more'::text)
            ELSE ((lower(rb.range) || ' to '::text) || upper(rb.range))
        END AS row_answer_label,
        CASE
            WHEN (ct.id IS NOT NULL) THEN 'tag'::text
            WHEN ((cq.resource_type)::text = 'User'::text) THEN 'registration_question'::text
            ELSE 'form_question'::text
        END AS column_kind,
    ct.id AS column_tag_id,
    ct.name AS column_tag_label,
    cq.id AS column_question_id,
    COALESCE(NULLIF((cq.title_multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
           FROM public.app_configurations ac
         LIMIT 1)), ''::text), ( SELECT t.value
           FROM jsonb_each_text(cq.title_multiloc) t(key, value)
          WHERE (t.value <> ''::text)
          ORDER BY t.key
         LIMIT 1)) AS column_question_label,
        CASE
            WHEN (cb.id IS NULL) THEN NULL::text
            WHEN ((cb.type)::text = 'CustomFieldBins::OptionBin'::text) THEN COALESCE(NULLIF((co.title_multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
               FROM public.app_configurations ac
             LIMIT 1)), ''::text), ( SELECT t.value
               FROM jsonb_each_text(co.title_multiloc) t(key, value)
              WHERE (t.value <> ''::text)
              ORDER BY t.key
             LIMIT 1))
            WHEN ((cb.type)::text = 'CustomFieldBins::ValueBin'::text) THEN ( SELECT string_agg(v.value, ', '::text) AS string_agg
               FROM jsonb_array_elements_text(cb."values") v(value))
            WHEN (lower(cb.range) IS NULL) THEN (upper(cb.range) || ' or less'::text)
            WHEN (upper(cb.range) IS NULL) THEN (lower(cb.range) || ' or more'::text)
            ELSE ((lower(cb.range) || ' to '::text) || upper(cb.range))
        END AS column_answer_label,
    c.count,
    c.lift,
    c.p_value,
    c.created_at
   FROM ((((((((((public.analysis_heatmap_cells c
     JOIN public.analysis_analyses a ON ((a.id = c.analysis_id)))
     LEFT JOIN public.phases ph ON ((ph.id = a.phase_id)))
     LEFT JOIN public.analysis_tags rt ON ((((c.row_type)::text = 'Analysis::Tag'::text) AND (rt.id = c.row_id))))
     LEFT JOIN public.custom_field_bins rb ON ((((c.row_type)::text = 'CustomFieldBin'::text) AND (rb.id = c.row_id))))
     LEFT JOIN public.custom_fields rq ON ((rq.id = rb.custom_field_id)))
     LEFT JOIN public.custom_field_options ro ON ((ro.id = rb.custom_field_option_id)))
     LEFT JOIN public.analysis_tags ct ON ((((c.column_type)::text = 'Analysis::Tag'::text) AND (ct.id = c.column_id))))
     LEFT JOIN public.custom_field_bins cb ON ((((c.column_type)::text = 'CustomFieldBin'::text) AND (cb.id = c.column_id))))
     LEFT JOIN public.custom_fields cq ON ((cq.id = cb.custom_field_id)))
     LEFT JOIN public.custom_field_options co ON ((co.id = cb.custom_field_option_id)))
  WHERE (((rt.id IS NOT NULL) OR (rq.id IS NOT NULL)) AND ((ct.id IS NOT NULL) OR (cq.id IS NOT NULL)));


--
-- Name: reporting_analysis_insights; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.reporting_analysis_insights AS
 SELECT ins.id,
    ins.analysis_id,
    COALESCE(a.project_id, ph.project_id) AS project_id,
    a.phase_id,
        CASE ins.insightable_type
            WHEN 'Analysis::Summary'::text THEN 'summary'::text
            WHEN 'Analysis::Question'::text THEN 'question'::text
            ELSE NULL::text
        END AS kind,
    q.question,
    COALESCE(s.summary, q.answer) AS body,
    ins.filters,
    ins.inputs_ids AS input_ids,
    COALESCE(s.accuracy, q.accuracy) AS accuracy,
    COALESCE(s.generated_at, q.generated_at) AS generated_at,
    ins.created_at
   FROM (((((public.analysis_insights ins
     JOIN public.analysis_analyses a ON ((a.id = ins.analysis_id)))
     LEFT JOIN public.phases ph ON ((ph.id = a.phase_id)))
     LEFT JOIN public.analysis_summaries s ON ((((ins.insightable_type)::text = 'Analysis::Summary'::text) AND (s.id = ins.insightable_id))))
     LEFT JOIN public.analysis_questions q ON ((((ins.insightable_type)::text = 'Analysis::Question'::text) AND (q.id = ins.insightable_id))))
     JOIN public.analysis_background_tasks task ON ((task.id = COALESCE(s.background_task_id, q.background_task_id))))
  WHERE ((NULLIF(COALESCE(s.summary, q.answer), ''::text) IS NOT NULL) AND ((task.state)::text <> 'in_progress'::text));


--
-- Name: reporting_comments; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.reporting_comments AS
 SELECT c.id,
    c.idea_id AS input_id,
    c.parent_id,
    c.author_id AS user_id,
    regexp_replace(COALESCE(NULLIF((c.body_multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
           FROM public.app_configurations ac
         LIMIT 1)), ''::text), ( SELECT t.value
           FROM jsonb_each_text(c.body_multiloc) t(key, value)
          WHERE (t.value <> ''::text)
          ORDER BY t.key
         LIMIT 1)), '<span[^>]*class="cl-mention-user"[^>]*>(?:[^<]|<(?!/span>))*</span>'::text, '@mention'::text, 'g'::text) AS body,
    c.likes_count,
    c.dislikes_count,
    c.created_at
   FROM (public.comments c
     JOIN public.ideas i ON ((i.id = c.idea_id)))
  WHERE (((c.publication_status)::text = 'published'::text) AND ((i.publication_status)::text = ANY (ARRAY[('submitted'::character varying)::text, ('published'::character varying)::text])) AND (i.deleted_at IS NULL));


--
-- Name: reporting_input_question_answers; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.reporting_input_question_answers AS
 WITH form_inputs AS (
         SELECT i.id,
            COALESCE(phase_form.id, project_form.id) AS form_id,
            form_ph.participation_method AS form_participation_method
           FROM (((public.ideas i
             LEFT JOIN public.custom_forms phase_form ON ((((phase_form.participation_context_type)::text = 'Phase'::text) AND (phase_form.participation_context_id = i.creation_phase_id))))
             LEFT JOIN public.custom_forms project_form ON ((((project_form.participation_context_type)::text = 'Project'::text) AND (project_form.participation_context_id = i.project_id))))
             LEFT JOIN public.phases form_ph ON (((phase_form.id IS NOT NULL) AND (form_ph.id = i.creation_phase_id))))
          WHERE (((i.publication_status)::text = ANY ((ARRAY['submitted'::character varying, 'published'::character varying])::text[])) AND (i.deleted_at IS NULL))
        )
 SELECT i.id AS input_id,
    q.id AS question_id,
    q.key AS question_key,
    q.input_type AS question_type,
    COALESCE(NULLIF((q.title_multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
           FROM public.app_configurations ac
         LIMIT 1)), ''::text), ( SELECT t.value
           FROM jsonb_each_text(q.title_multiloc) t(key, value)
          WHERE (t.value <> ''::text)
          ORDER BY t.key
         LIMIT 1)) AS question_label,
        CASE
            WHEN ((q.input_type)::text = ANY (ARRAY[('number'::character varying)::text, ('linear_scale'::character varying)::text, ('rating'::character varying)::text, ('sentiment_linear_scale'::character varying)::text, ('file_upload'::character varying)::text, ('shapefile_upload'::character varying)::text, ('point'::character varying)::text, ('line'::character varying)::text, ('polygon'::character varying)::text, ('multipoint'::character varying)::text])) THEN NULL::text
            ELSE (a.value #>> '{}'::text[])
        END AS value_text,
        CASE
            WHEN (((q.input_type)::text = ANY (ARRAY[('number'::character varying)::text, ('linear_scale'::character varying)::text, ('rating'::character varying)::text, ('sentiment_linear_scale'::character varying)::text])) AND (jsonb_typeof(a.value) = 'number'::text)) THEN ((a.value #>> '{}'::text[]))::numeric
            ELSE NULL::numeric
        END AS value_numeric,
    COALESCE(NULLIF((label.multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
           FROM public.app_configurations ac
         LIMIT 1)), ''::text), ( SELECT t.value
           FROM jsonb_each_text(label.multiloc) t(key, value)
          WHERE (t.value <> ''::text)
          ORDER BY t.key
         LIMIT 1)) AS value_label,
        CASE
            WHEN ((i.form_participation_method)::text = 'community_monitor_survey'::text) THEN COALESCE(q.question_category, 'other'::character varying)
            ELSE NULL::character varying
        END AS question_category,
    NULL::text AS statement_key,
    NULL::text AS statement_label,
        CASE
            WHEN ((q.input_type)::text = ANY (ARRAY[('point'::character varying)::text, ('line'::character varying)::text, ('polygon'::character varying)::text, ('multipoint'::character varying)::text])) THEN a.value
            ELSE NULL::jsonb
        END AS value_geojson
   FROM (((form_inputs i
     JOIN public.custom_fields q ON ((((q.resource_type)::text = 'CustomForm'::text) AND (q.resource_id = i.form_id) AND ((q.input_type)::text = ANY (ARRAY[('text'::character varying)::text, ('multiline_text'::character varying)::text, ('select'::character varying)::text, ('select_image'::character varying)::text, ('checkbox'::character varying)::text, ('date'::character varying)::text, ('number'::character varying)::text, ('linear_scale'::character varying)::text, ('rating'::character varying)::text, ('sentiment_linear_scale'::character varying)::text, ('file_upload'::character varying)::text, ('shapefile_upload'::character varying)::text, ('point'::character varying)::text, ('line'::character varying)::text, ('polygon'::character varying)::text, ('multipoint'::character varying)::text])))))
     JOIN public.custom_field_answers a ON ((((a.answerable_type)::text = 'Idea'::text) AND (a.answerable_id = i.id) AND ((a.key)::text = (q.key)::text))))
     CROSS JOIN LATERAL ( SELECT
                CASE
                    WHEN ((q.input_type)::text = ANY (ARRAY[('select'::character varying)::text, ('select_image'::character varying)::text])) THEN ( SELECT o.title_multiloc
                       FROM public.custom_field_options o
                      WHERE ((o.custom_field_id = q.id) AND ((o.key)::text = (a.value #>> '{}'::text[]))))
                    WHEN (((q.input_type)::text = ANY (ARRAY[('linear_scale'::character varying)::text, ('sentiment_linear_scale'::character varying)::text])) AND (jsonb_typeof(a.value) = 'number'::text)) THEN
                    CASE (a.value #>> '{}'::text[])
                        WHEN '1'::text THEN q.linear_scale_label_1_multiloc
                        WHEN '2'::text THEN q.linear_scale_label_2_multiloc
                        WHEN '3'::text THEN q.linear_scale_label_3_multiloc
                        WHEN '4'::text THEN q.linear_scale_label_4_multiloc
                        WHEN '5'::text THEN q.linear_scale_label_5_multiloc
                        WHEN '6'::text THEN q.linear_scale_label_6_multiloc
                        WHEN '7'::text THEN q.linear_scale_label_7_multiloc
                        WHEN '8'::text THEN q.linear_scale_label_8_multiloc
                        WHEN '9'::text THEN q.linear_scale_label_9_multiloc
                        WHEN '10'::text THEN q.linear_scale_label_10_multiloc
                        WHEN '11'::text THEN q.linear_scale_label_11_multiloc
                        ELSE NULL::jsonb
                    END
                    ELSE NULL::jsonb
                END AS multiloc) label)
  WHERE (((q.input_type)::text <> ALL (ARRAY[('file_upload'::character varying)::text, ('shapefile_upload'::character varying)::text])) OR (EXISTS ( SELECT 1
           FROM public.file_attachments fa
          WHERE (fa.id =
                CASE
                    WHEN ((a.value ->> 'id'::text) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'::text) THEN ((a.value ->> 'id'::text))::uuid
                    ELSE NULL::uuid
                END))) OR (EXISTS ( SELECT 1
           FROM public.idea_files f
          WHERE (f.id =
                CASE
                    WHEN ((a.value ->> 'id'::text) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'::text) THEN ((a.value ->> 'id'::text))::uuid
                    ELSE NULL::uuid
                END))))
UNION ALL
 SELECT i.id AS input_id,
    q.id AS question_id,
    q.key AS question_key,
    q.input_type AS question_type,
    COALESCE(NULLIF((q.title_multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
           FROM public.app_configurations ac
         LIMIT 1)), ''::text), ( SELECT t.value
           FROM jsonb_each_text(q.title_multiloc) t(key, value)
          WHERE (t.value <> ''::text)
          ORDER BY t.key
         LIMIT 1)) AS question_label,
    selected.value AS value_text,
    NULL::numeric AS value_numeric,
    COALESCE(NULLIF((o.title_multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
           FROM public.app_configurations ac
         LIMIT 1)), ''::text), ( SELECT t.value
           FROM jsonb_each_text(o.title_multiloc) t(key, value)
          WHERE (t.value <> ''::text)
          ORDER BY t.key
         LIMIT 1)) AS value_label,
        CASE
            WHEN ((i.form_participation_method)::text = 'community_monitor_survey'::text) THEN COALESCE(q.question_category, 'other'::character varying)
            ELSE NULL::character varying
        END AS question_category,
    NULL::text AS statement_key,
    NULL::text AS statement_label,
    NULL::jsonb AS value_geojson
   FROM ((((form_inputs i
     JOIN public.custom_fields q ON ((((q.resource_type)::text = 'CustomForm'::text) AND (q.resource_id = i.form_id) AND ((q.input_type)::text = ANY (ARRAY[('multiselect'::character varying)::text, ('multiselect_image'::character varying)::text])))))
     JOIN public.custom_field_answers a ON ((((a.answerable_type)::text = 'Idea'::text) AND (a.answerable_id = i.id) AND ((a.key)::text = (q.key)::text))))
     CROSS JOIN LATERAL jsonb_array_elements_text(a.value) selected(value))
     LEFT JOIN public.custom_field_options o ON (((o.custom_field_id = q.id) AND ((o.key)::text = selected.value))))
  WHERE (jsonb_typeof(a.value) = 'array'::text)
UNION ALL
 SELECT i.id AS input_id,
    q.id AS question_id,
    q.key AS question_key,
    q.input_type AS question_type,
    COALESCE(NULLIF((q.title_multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
           FROM public.app_configurations ac
         LIMIT 1)), ''::text), ( SELECT t.value
           FROM jsonb_each_text(q.title_multiloc) t(key, value)
          WHERE (t.value <> ''::text)
          ORDER BY t.key
         LIMIT 1)) AS question_label,
    ranked.value AS value_text,
    (ranked.rank)::numeric AS value_numeric,
    COALESCE(NULLIF((o.title_multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
           FROM public.app_configurations ac
         LIMIT 1)), ''::text), ( SELECT t.value
           FROM jsonb_each_text(o.title_multiloc) t(key, value)
          WHERE (t.value <> ''::text)
          ORDER BY t.key
         LIMIT 1)) AS value_label,
        CASE
            WHEN ((i.form_participation_method)::text = 'community_monitor_survey'::text) THEN COALESCE(q.question_category, 'other'::character varying)
            ELSE NULL::character varying
        END AS question_category,
    NULL::text AS statement_key,
    NULL::text AS statement_label,
    NULL::jsonb AS value_geojson
   FROM ((((form_inputs i
     JOIN public.custom_fields q ON ((((q.resource_type)::text = 'CustomForm'::text) AND (q.resource_id = i.form_id) AND ((q.input_type)::text = 'ranking'::text))))
     JOIN public.custom_field_answers a ON ((((a.answerable_type)::text = 'Idea'::text) AND (a.answerable_id = i.id) AND ((a.key)::text = (q.key)::text))))
     CROSS JOIN LATERAL jsonb_array_elements_text(a.value) WITH ORDINALITY ranked(value, rank))
     LEFT JOIN public.custom_field_options o ON (((o.custom_field_id = q.id) AND ((o.key)::text = ranked.value))))
  WHERE (jsonb_typeof(a.value) = 'array'::text)
UNION ALL
 SELECT i.id AS input_id,
    q.id AS question_id,
    q.key AS question_key,
    q.input_type AS question_type,
    COALESCE(NULLIF((q.title_multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
           FROM public.app_configurations ac
         LIMIT 1)), ''::text), ( SELECT t.value
           FROM jsonb_each_text(q.title_multiloc) t(key, value)
          WHERE (t.value <> ''::text)
          ORDER BY t.key
         LIMIT 1)) AS question_label,
    NULL::text AS value_text,
        CASE
            WHEN (jsonb_typeof(answered.value) = 'number'::text) THEN ((answered.value #>> '{}'::text[]))::numeric
            ELSE NULL::numeric
        END AS value_numeric,
    COALESCE(NULLIF((label.multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
           FROM public.app_configurations ac
         LIMIT 1)), ''::text), ( SELECT t.value
           FROM jsonb_each_text(label.multiloc) t(key, value)
          WHERE (t.value <> ''::text)
          ORDER BY t.key
         LIMIT 1)) AS value_label,
        CASE
            WHEN ((i.form_participation_method)::text = 'community_monitor_survey'::text) THEN COALESCE(q.question_category, 'other'::character varying)
            ELSE NULL::character varying
        END AS question_category,
    answered.key AS statement_key,
    COALESCE(NULLIF((s.title_multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
           FROM public.app_configurations ac
         LIMIT 1)), ''::text), ( SELECT t.value
           FROM jsonb_each_text(s.title_multiloc) t(key, value)
          WHERE (t.value <> ''::text)
          ORDER BY t.key
         LIMIT 1)) AS statement_label,
    NULL::jsonb AS value_geojson
   FROM (((((form_inputs i
     JOIN public.custom_fields q ON ((((q.resource_type)::text = 'CustomForm'::text) AND (q.resource_id = i.form_id) AND ((q.input_type)::text = 'matrix_linear_scale'::text))))
     JOIN public.custom_field_answers a ON ((((a.answerable_type)::text = 'Idea'::text) AND (a.answerable_id = i.id) AND ((a.key)::text = (q.key)::text))))
     CROSS JOIN LATERAL jsonb_each(a.value) answered(key, value))
     JOIN public.custom_field_matrix_statements s ON (((s.custom_field_id = q.id) AND ((s.key)::text = answered.key))))
     CROSS JOIN LATERAL ( SELECT
                CASE answered.value
                    WHEN '1'::jsonb THEN q.linear_scale_label_1_multiloc
                    WHEN '2'::jsonb THEN q.linear_scale_label_2_multiloc
                    WHEN '3'::jsonb THEN q.linear_scale_label_3_multiloc
                    WHEN '4'::jsonb THEN q.linear_scale_label_4_multiloc
                    WHEN '5'::jsonb THEN q.linear_scale_label_5_multiloc
                    WHEN '6'::jsonb THEN q.linear_scale_label_6_multiloc
                    WHEN '7'::jsonb THEN q.linear_scale_label_7_multiloc
                    WHEN '8'::jsonb THEN q.linear_scale_label_8_multiloc
                    WHEN '9'::jsonb THEN q.linear_scale_label_9_multiloc
                    WHEN '10'::jsonb THEN q.linear_scale_label_10_multiloc
                    WHEN '11'::jsonb THEN q.linear_scale_label_11_multiloc
                    ELSE NULL::jsonb
                END AS multiloc) label)
  WHERE ((jsonb_typeof(a.value) = 'object'::text) AND (answered.value IN ( SELECT to_jsonb(generate_series(1, q.maximum)) AS to_jsonb)));


--
-- Name: reporting_community_monitor_scores; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.reporting_community_monitor_scores AS
 WITH responses AS (
         SELECT ph.id AS phase_id,
            ((i.created_at AT TIME ZONE 'UTC'::text) AT TIME ZONE COALESCE(( SELECT ((ac.settings -> 'core'::text) ->> 'timezone'::text)
                   FROM public.app_configurations ac
                 LIMIT 1), 'UTC'::text)) AS local_created_at,
            a.question_id,
            a.question_label,
            a.question_category,
            a.value_numeric,
            COALESCE((u.roles <> '[]'::jsonb), false) AS staff
           FROM (((((public.reporting_input_question_answers a
             JOIN public.ideas i ON ((i.id = a.input_id)))
             JOIN public.phases ph ON ((ph.id = i.creation_phase_id)))
             JOIN public.ideas_phases ip ON (((ip.idea_id = i.id) AND (ip.phase_id = ph.id))))
             JOIN public.custom_fields q ON ((q.id = a.question_id)))
             LEFT JOIN public.users u ON ((u.id = i.author_id)))
          WHERE (((ph.participation_method)::text = 'community_monitor_survey'::text) AND ((i.publication_status)::text = 'published'::text) AND ((a.question_type)::text = 'sentiment_linear_scale'::text) AND (a.value_numeric IS NOT NULL) AND q.enabled)
        )
 SELECT phase_id,
    (EXTRACT(year FROM local_created_at))::integer AS year,
    (EXTRACT(quarter FROM local_created_at))::integer AS quarter,
    question_id,
    question_label,
    question_category,
    staff,
    (count(*))::integer AS answer_count,
    sum(value_numeric) AS answer_sum,
    round((sum(value_numeric) / (count(*))::numeric), 1) AS average
   FROM responses
  GROUP BY phase_id, ((EXTRACT(year FROM local_created_at))::integer), ((EXTRACT(quarter FROM local_created_at))::integer), question_id, question_label, question_category, staff;


--
-- Name: reporting_contributions; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.reporting_contributions AS
 SELECT i.id,
    'input'::text AS type,
    NULL::text AS parent_type,
    NULL::uuid AS parent_id,
    i.contributed_at,
    i.created_at,
    COALESCE(creation_ph.participation_method, 'ideation'::character varying) AS participation_method,
    i.project_id,
    COALESCE(i.creation_phase_id, inferred_ph.id) AS phase_id,
    i.author_id AS user_id,
    COALESCE((i.author_id)::text, (i.author_hash)::text, (i.id)::text) AS participant_id
   FROM ((( SELECT ideas.id,
            ideas.title_multiloc,
            ideas.body_multiloc,
            ideas.publication_status,
            ideas.published_at,
            ideas.project_id,
            ideas.author_id,
            ideas.created_at,
            ideas.updated_at,
            ideas.likes_count,
            ideas.dislikes_count,
            ideas.location_point,
            ideas.location_description,
            ideas.comments_count,
            ideas.idea_status_id,
            ideas.slug,
            ideas.budget,
            ideas.baskets_count,
            ideas.official_feedbacks_count,
            ideas.assignee_id,
            ideas.assigned_at,
            ideas.proposed_budget,
            ideas.custom_field_values,
            ideas.creation_phase_id,
            ideas.author_hash,
            ideas.anonymous,
            ideas.internal_comments_count,
            ideas.votes_count,
            ideas.followers_count,
            ideas.submitted_at,
            ideas.manual_votes_amount,
            ideas.manual_votes_last_updated_by_id,
            ideas.manual_votes_last_updated_at,
            ideas.neutral_reactions_count,
            ideas.weglot_data,
            ideas.channel,
            ideas.edited_by_manager_at,
            ideas.deleted_at,
            ideas.deleted_by_id,
            COALESCE(ideas.submitted_at, ideas.published_at, ideas.created_at) AS contributed_at
           FROM public.ideas
          WHERE (((ideas.publication_status)::text = 'published'::text) AND (ideas.deleted_at IS NULL))) i
     LEFT JOIN public.phases creation_ph ON ((creation_ph.id = i.creation_phase_id)))
     LEFT JOIN public.phases inferred_ph ON (((i.creation_phase_id IS NULL) AND (inferred_ph.project_id = i.project_id) AND ((inferred_ph.placement_type)::text = 'on_timeline'::text) AND (i.contributed_at >= inferred_ph.start_at) AND ((inferred_ph.end_at IS NULL) OR (i.contributed_at < inferred_ph.end_at)))))
UNION ALL
 SELECT c.id,
    'comment'::text AS type,
    'input'::text AS parent_type,
    c.idea_id AS parent_id,
    c.created_at AS contributed_at,
    c.created_at,
    COALESCE(inferred_ph.participation_method, input_creation_ph.participation_method, 'ideation'::character varying) AS participation_method,
    i.project_id,
    inferred_ph.id AS phase_id,
    c.author_id AS user_id,
    COALESCE((c.author_id)::text, (c.author_hash)::text, (c.id)::text) AS participant_id
   FROM (((public.comments c
     LEFT JOIN public.ideas i ON ((i.id = c.idea_id)))
     LEFT JOIN public.phases input_creation_ph ON ((input_creation_ph.id = i.creation_phase_id)))
     LEFT JOIN public.phases inferred_ph ON (((inferred_ph.project_id = i.project_id) AND ((inferred_ph.placement_type)::text = 'on_timeline'::text) AND (c.created_at >= inferred_ph.start_at) AND ((inferred_ph.end_at IS NULL) OR (c.created_at < inferred_ph.end_at)))))
  WHERE (((c.publication_status)::text = 'published'::text) AND (i.deleted_at IS NULL))
UNION ALL
 SELECT r.id,
    'reaction'::text AS type,
    r.parent_type,
    r.parent_id,
    r.created_at AS contributed_at,
    r.created_at,
    COALESCE(inferred_ph.participation_method, input_creation_ph.participation_method, 'ideation'::character varying) AS participation_method,
    r.project_id,
    inferred_ph.id AS phase_id,
    r.user_id,
    COALESCE((r.user_id)::text, (r.id)::text) AS participant_id
   FROM ((( SELECT reactions.id,
            reactions.user_id,
            reactions.created_at,
                CASE
                    WHEN ((reactions.reactable_type)::text = 'Idea'::text) THEN 'input'::text
                    ELSE 'comment'::text
                END AS parent_type,
            reactions.reactable_id AS parent_id,
            COALESCE(ri.project_id, rci.project_id) AS project_id,
            COALESCE(ri.creation_phase_id, rci.creation_phase_id) AS input_creation_phase_id
           FROM (((public.reactions
             LEFT JOIN public.ideas ri ON ((((reactions.reactable_type)::text = 'Idea'::text) AND (ri.id = reactions.reactable_id))))
             LEFT JOIN public.comments rc ON ((((reactions.reactable_type)::text = 'Comment'::text) AND (rc.id = reactions.reactable_id))))
             LEFT JOIN public.ideas rci ON ((rci.id = rc.idea_id)))
          WHERE (((reactions.reactable_type)::text = ANY (ARRAY[('Idea'::character varying)::text, ('Comment'::character varying)::text])) AND (ri.deleted_at IS NULL) AND (rci.deleted_at IS NULL))) r
     LEFT JOIN public.phases input_creation_ph ON ((input_creation_ph.id = r.input_creation_phase_id)))
     LEFT JOIN public.phases inferred_ph ON (((inferred_ph.project_id = r.project_id) AND ((inferred_ph.placement_type)::text = 'on_timeline'::text) AND (r.created_at >= inferred_ph.start_at) AND ((inferred_ph.end_at IS NULL) OR (r.created_at < inferred_ph.end_at)))))
UNION ALL
 SELECT bi.id,
    'vote'::text AS type,
    'input'::text AS parent_type,
    bi.idea_id AS parent_id,
    b.submitted_at AS contributed_at,
    bi.created_at,
    ph.participation_method,
    ph.project_id,
    b.phase_id,
    b.user_id,
    COALESCE((b.user_id)::text, (b.id)::text) AS participant_id
   FROM ((public.baskets_ideas bi
     JOIN public.baskets b ON ((b.id = bi.basket_id)))
     LEFT JOIN public.phases ph ON ((ph.id = b.phase_id)))
  WHERE (b.submitted_at IS NOT NULL)
UNION ALL
 SELECT vv.id,
    'volunteering'::text AS type,
    NULL::text AS parent_type,
    NULL::uuid AS parent_id,
    vv.created_at AS contributed_at,
    vv.created_at,
    ph.participation_method,
    ph.project_id,
    vc.phase_id,
    vv.user_id,
    COALESCE((vv.user_id)::text, (vv.id)::text) AS participant_id
   FROM ((public.volunteering_volunteers vv
     JOIN public.volunteering_causes vc ON ((vc.id = vv.cause_id)))
     LEFT JOIN public.phases ph ON ((ph.id = vc.phase_id)))
UNION ALL
 SELECT pr.id,
    'poll_response'::text AS type,
    NULL::text AS parent_type,
    NULL::uuid AS parent_id,
    pr.created_at AS contributed_at,
    pr.created_at,
    ph.participation_method,
    ph.project_id,
    pr.phase_id,
    pr.user_id,
    COALESCE((pr.user_id)::text, (pr.id)::text) AS participant_id
   FROM (public.polls_responses pr
     LEFT JOIN public.phases ph ON ((ph.id = pr.phase_id)))
UNION ALL
 SELECT ea.id,
    'attendance'::text AS type,
    'event'::text AS parent_type,
    ea.event_id AS parent_id,
    ea.created_at AS contributed_at,
    ea.created_at,
    NULL::character varying AS participation_method,
    e.project_id,
    NULL::uuid AS phase_id,
    ea.attendee_id AS user_id,
    (ea.attendee_id)::text AS participant_id
   FROM (public.events_attendances ea
     LEFT JOIN public.events e ON ((e.id = ea.event_id)));


--
-- Name: reporting_email_deliveries; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.reporting_email_deliveries AS
 SELECT c.id AS campaign_id,
    lower(regexp_replace(regexp_replace("substring"((c.type)::text, '([^:]+)$'::text), '([A-Z]+)([A-Z][a-z])'::text, '\1_\2'::text, 'g'::text), '([a-z\d])([A-Z])'::text, '\1_\2'::text, 'g'::text)) AS campaign_type,
    ((c.type)::text = ANY (ARRAY[('EmailCampaigns::Campaigns::Manual'::character varying)::text, ('EmailCampaigns::Campaigns::ManualProjectParticipants'::character varying)::text])) AS manual,
        CASE
            WHEN ((c.type)::text = ANY (ARRAY[('EmailCampaigns::Campaigns::Manual'::character varying)::text, ('EmailCampaigns::Campaigns::ManualProjectParticipants'::character varying)::text])) THEN COALESCE(NULLIF((c.subject_multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
               FROM public.app_configurations ac
             LIMIT 1)), ''::text), ( SELECT t.value
               FROM jsonb_each_text(c.subject_multiloc) t(key, value)
              WHERE (t.value <> ''::text)
              ORDER BY t.key
             LIMIT 1))
            ELSE NULL::text
        END AS subject,
        CASE c.context_type
            WHEN 'Project'::text THEN c.context_id
            WHEN 'Phase'::text THEN ph.project_id
            ELSE NULL::uuid
        END AS project_id,
    (((d.sent_at AT TIME ZONE 'UTC'::text) AT TIME ZONE COALESCE(( SELECT ((ac.settings -> 'core'::text) ->> 'timezone'::text)
           FROM public.app_configurations ac
         LIMIT 1), 'UTC'::text)))::date AS sent_date,
    (count(*))::integer AS sent_count,
    (count(*) FILTER (WHERE ((d.delivery_status)::text = 'bounced'::text)))::integer AS bounced_count,
    (count(*) FILTER (WHERE ((d.delivery_status)::text = 'failed'::text)))::integer AS failed_count,
    (count(*) FILTER (WHERE ((d.delivery_status)::text = ANY (ARRAY[('accepted'::character varying)::text, ('delivered'::character varying)::text, ('opened'::character varying)::text, ('clicked'::character varying)::text]))))::integer AS accepted_count,
    (count(*) FILTER (WHERE ((d.delivery_status)::text = ANY (ARRAY[('delivered'::character varying)::text, ('opened'::character varying)::text, ('clicked'::character varying)::text]))))::integer AS delivered_count,
    (count(*) FILTER (WHERE ((d.delivery_status)::text = ANY (ARRAY[('opened'::character varying)::text, ('clicked'::character varying)::text]))))::integer AS opened_count,
    (count(*) FILTER (WHERE ((d.delivery_status)::text = 'clicked'::text)))::integer AS clicked_count
   FROM ((public.email_campaigns_deliveries d
     JOIN public.email_campaigns_campaigns c ON ((c.id = d.campaign_id)))
     LEFT JOIN public.phases ph ON ((((c.context_type)::text = 'Phase'::text) AND (ph.id = c.context_id))))
  GROUP BY c.id, c.type, c.subject_multiloc, c.context_type, c.context_id, ph.project_id, ((((d.sent_at AT TIME ZONE 'UTC'::text) AT TIME ZONE COALESCE(( SELECT ((ac.settings -> 'core'::text) ->> 'timezone'::text)
           FROM public.app_configurations ac
         LIMIT 1), 'UTC'::text)))::date);


--
-- Name: reporting_events; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.reporting_events AS
 SELECT id,
    project_id,
    COALESCE(NULLIF((title_multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
           FROM public.app_configurations ac
         LIMIT 1)), ''::text), ( SELECT t.value
           FROM jsonb_each_text(e.title_multiloc) t(key, value)
          WHERE (t.value <> ''::text)
          ORDER BY t.key
         LIMIT 1)) AS title,
    title_multiloc,
    start_at,
    end_at,
    COALESCE(NULLIF((address_1)::text, ''::text), NULLIF((location_multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
           FROM public.app_configurations ac
         LIMIT 1)), ''::text), ( SELECT t.value
           FROM jsonb_each_text(e.location_multiloc) t(key, value)
          WHERE (t.value <> ''::text)
          ORDER BY t.key
         LIMIT 1)) AS location,
    COALESCE(NULLIF((address_2_multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
           FROM public.app_configurations ac
         LIMIT 1)), ''::text), ( SELECT t.value
           FROM jsonb_each_text(e.address_2_multiloc) t(key, value)
          WHERE (t.value <> ''::text)
          ORDER BY t.key
         LIMIT 1)) AS location_details,
    NULLIF((online_link)::text, ''::text) AS online_link,
    NULLIF((using_url)::text, ''::text) AS external_registration_url,
    attendees_count,
    maximum_attendees,
    created_at
   FROM public.events e;


--
-- Name: reporting_input_analysis_tags; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.reporting_input_analysis_tags AS
 SELECT tg.id,
    tg.input_id,
    a.id AS analysis_id,
    COALESCE(a.project_id, ph.project_id) AS project_id,
    a.phase_id,
    t.id AS tag_id,
    t.name AS tag_label,
    t.tag_type,
    (tg.background_task_id IS NOT NULL) AS auto_tagged,
    tg.created_at
   FROM ((((public.analysis_taggings tg
     JOIN public.analysis_tags t ON ((t.id = tg.tag_id)))
     JOIN public.analysis_analyses a ON ((a.id = t.analysis_id)))
     LEFT JOIN public.phases ph ON ((ph.id = a.phase_id)))
     JOIN public.ideas i ON ((i.id = tg.input_id)))
  WHERE (((i.publication_status)::text = ANY ((ARRAY['submitted'::character varying, 'published'::character varying])::text[])) AND (i.deleted_at IS NULL));


--
-- Name: reporting_input_imports; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.reporting_input_imports AS
 SELECT ii.id,
    ii.idea_id AS input_id,
    f.import_type AS source,
    (f.parsed_value ->> 'parser'::text) AS parser,
    ii.import_user_id AS user_id,
    ii.user_created,
    ii.locale,
    ii.approved_at,
    ii.created_at
   FROM ((public.idea_imports ii
     JOIN public.ideas i ON ((i.id = ii.idea_id)))
     LEFT JOIN public.idea_import_files f ON ((f.id = ii.file_id)))
  WHERE (((i.publication_status)::text = ANY (ARRAY[('submitted'::character varying)::text, ('published'::character varying)::text])) AND (i.deleted_at IS NULL));


--
-- Name: reporting_input_phases; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.reporting_input_phases AS
 SELECT ip.id,
    ip.idea_id AS input_id,
    ip.phase_id,
    ip.created_at
   FROM (public.ideas_phases ip
     JOIN public.ideas i ON ((i.id = ip.idea_id)))
  WHERE (((i.publication_status)::text = ANY ((ARRAY['submitted'::character varying, 'published'::character varying])::text[])) AND (i.deleted_at IS NULL));


--
-- Name: reporting_input_reactions; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.reporting_input_reactions AS
 SELECT r.id,
    r.reactable_id AS input_id,
    r.user_id,
    r.created_at AS reacted_at,
    r.mode
   FROM (public.reactions r
     JOIN public.ideas i ON ((i.id = r.reactable_id)))
  WHERE (((r.reactable_type)::text = 'Idea'::text) AND (i.deleted_at IS NULL));


--
-- Name: reporting_input_status_changes; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.reporting_input_status_changes AS
 WITH changes AS (
         SELECT a.id,
            a.item_id AS input_id,
            a.action,
                CASE
                    WHEN ((a.action)::text = 'changed_status'::text) THEN ((a.payload -> 'change'::text) ->> 0)
                    ELSE NULL::text
                END AS from_id,
                CASE
                    WHEN ((a.action)::text = 'changed_status'::text) THEN ((a.payload -> 'change'::text) ->> 1)
                    ELSE NULL::text
                END AS to_id,
            (a.payload ->> 'input_status_from_code'::text) AS from_code,
            (a.payload ->> 'input_status_to_code'::text) AS to_code,
            a.acted_at
           FROM (public.activities a
             JOIN public.ideas i ON ((i.id = a.item_id)))
          WHERE (((a.item_type)::text = 'Idea'::text) AND ((a.action)::text = ANY (ARRAY[('changed_status'::character varying)::text, ('changed_input_status'::character varying)::text])) AND ((i.publication_status)::text = ANY (ARRAY[('submitted'::character varying)::text, ('published'::character varying)::text])) AND (i.deleted_at IS NULL))
        )
 SELECT c.id,
    c.input_id,
    from_s.id AS from_status_id,
    COALESCE(NULLIF((from_s.title_multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
           FROM public.app_configurations ac
         LIMIT 1)), ''::text), ( SELECT t.value
           FROM jsonb_each_text(from_s.title_multiloc) t(key, value)
          WHERE (t.value <> ''::text)
          ORDER BY t.key
         LIMIT 1)) AS from_status_label,
    COALESCE(from_s.code, (c.from_code)::character varying) AS from_status_code,
    to_s.id AS to_status_id,
    COALESCE(NULLIF((to_s.title_multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
           FROM public.app_configurations ac
         LIMIT 1)), ''::text), ( SELECT t.value
           FROM jsonb_each_text(to_s.title_multiloc) t(key, value)
          WHERE (t.value <> ''::text)
          ORDER BY t.key
         LIMIT 1)) AS to_status_label,
    COALESCE(to_s.code, (c.to_code)::character varying) AS to_status_code,
    c.acted_at AS changed_at
   FROM ((changes c
     LEFT JOIN LATERAL ( SELECT s.id,
            s.title_multiloc,
            s.code
           FROM public.idea_statuses s
          WHERE ((((c.action)::text = 'changed_status'::text) AND ((s.id)::text = c.from_id)) OR (((c.action)::text = 'changed_input_status'::text) AND ((s.participation_method)::text = 'proposals'::text) AND ((s.code)::text = c.from_code)))
          ORDER BY s.ordering
         LIMIT 1) from_s ON (true))
     LEFT JOIN LATERAL ( SELECT s.id,
            s.title_multiloc,
            s.code
           FROM public.idea_statuses s
          WHERE ((((c.action)::text = 'changed_status'::text) AND ((s.id)::text = c.to_id)) OR (((c.action)::text = 'changed_input_status'::text) AND ((s.participation_method)::text = 'proposals'::text) AND ((s.code)::text = c.to_code)))
          ORDER BY s.ordering
         LIMIT 1) to_s ON (true));


--
-- Name: reporting_input_tags; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.reporting_input_tags AS
 SELECT iit.id,
    iit.idea_id AS input_id,
    iit.input_topic_id AS tag_id,
    COALESCE(NULLIF((it.title_multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
           FROM public.app_configurations ac
         LIMIT 1)), ''::text), ( SELECT t.value
           FROM jsonb_each_text(it.title_multiloc) t(key, value)
          WHERE (t.value <> ''::text)
          ORDER BY t.key
         LIMIT 1)) AS tag_label,
    it.parent_id AS parent_tag_id
   FROM ((public.ideas_input_topics iit
     JOIN public.input_topics it ON ((it.id = iit.input_topic_id)))
     JOIN public.ideas i ON ((i.id = iit.idea_id)))
  WHERE (((i.publication_status)::text = ANY ((ARRAY['submitted'::character varying, 'published'::character varying])::text[])) AND (i.deleted_at IS NULL));


--
-- Name: reporting_input_votes; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.reporting_input_votes AS
 SELECT bi.id,
    bi.idea_id AS input_id,
    b.user_id,
    b.submitted_at AS voted_at,
    bi.votes AS weight,
    b.phase_id
   FROM (public.baskets_ideas bi
     JOIN public.baskets b ON ((b.id = bi.basket_id)))
  WHERE (b.submitted_at IS NOT NULL);


--
-- Name: reporting_inputs; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.reporting_inputs AS
 SELECT i.id,
    COALESCE(NULLIF((i.title_multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
           FROM public.app_configurations ac
         LIMIT 1)), ''::text), ( SELECT t.value
           FROM jsonb_each_text(i.title_multiloc) t(key, value)
          WHERE (t.value <> ''::text)
          ORDER BY t.key
         LIMIT 1)) AS title,
    i.created_at,
    i.submitted_at,
    i.published_at,
    i.author_id AS user_id,
    i.project_id,
    i.creation_phase_id,
    COALESCE(creation_ph.participation_method, 'ideation'::character varying) AS participation_method,
    s.id AS status_id,
    COALESCE(NULLIF((s.title_multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
           FROM public.app_configurations ac
         LIMIT 1)), ''::text), ( SELECT t.value
           FROM jsonb_each_text(s.title_multiloc) t(key, value)
          WHERE (t.value <> ''::text)
          ORDER BY t.key
         LIMIT 1)) AS status_label,
    s.code AS status_code,
    (EXISTS ( SELECT 1
           FROM public.idea_imports ii
          WHERE (ii.idea_id = i.id))) AS imported,
    ((EXISTS ( SELECT 1
           FROM public.official_feedbacks ofb
          WHERE (ofb.idea_id = i.id))) OR (EXISTS ( SELECT 1
           FROM public.activities a
          WHERE (((a.item_type)::text = 'Idea'::text) AND ((a.action)::text = 'changed_status'::text) AND (a.item_id = i.id))))) AS received_feedback,
    i.likes_count,
    i.dislikes_count,
    i.comments_count,
    i.votes_count,
    COALESCE(i.manual_votes_amount, 0) AS offline_votes_count,
    COALESCE(NULLIF((i.body_multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
           FROM public.app_configurations ac
         LIMIT 1)), ''::text), ( SELECT t.value
           FROM jsonb_each_text(i.body_multiloc) t(key, value)
          WHERE (t.value <> ''::text)
          ORDER BY t.key
         LIMIT 1)) AS body
   FROM ((public.ideas i
     LEFT JOIN public.phases creation_ph ON ((creation_ph.id = i.creation_phase_id)))
     LEFT JOIN public.idea_statuses s ON ((s.id = i.idea_status_id)))
  WHERE (((i.publication_status)::text = ANY ((ARRAY['submitted'::character varying, 'published'::character varying])::text[])) AND (i.deleted_at IS NULL));


--
-- Name: reporting_invites; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.reporting_invites AS
 WITH accepted_invites AS (
         SELECT DISTINCT activities.item_id AS invite_id
           FROM public.activities
          WHERE (((activities.item_type)::text = 'Invite'::text) AND ((activities.action)::text = 'accepted'::text))
        )
 SELECT (((a.acted_at AT TIME ZONE 'UTC'::text) AT TIME ZONE COALESCE(( SELECT ((ac.settings -> 'core'::text) ->> 'timezone'::text)
           FROM public.app_configurations ac
         LIMIT 1), 'UTC'::text)))::date AS invited_date,
        CASE
            WHEN (u.id IS NULL) THEN NULL::text
            WHEN (u.roles @> '[{"type": "admin"}]'::jsonb) THEN 'admin'::text
            WHEN (u.roles @> '[{"type": "space_moderator"}]'::jsonb) THEN 'space_moderator'::text
            WHEN (u.roles @> '[{"type": "project_folder_moderator"}]'::jsonb) THEN 'project_folder_moderator'::text
            WHEN (u.roles @> '[{"type": "project_moderator"}]'::jsonb) THEN 'project_moderator'::text
            ELSE 'former_staff'::text
        END AS inviter_role,
    COALESCE((((u.email)::text ~* 'citizenlab\.(eu|be|ch|de|nl|co|uk|us|cl|dk|pl)$'::text) OR ((u.email)::text ~* 'govocal\.(com|eu|be|ch|de|nl|co|uk|us|cl|dk|pl)$'::text)), false) AS govocal_staff,
    (count(*))::integer AS invites_count,
    (count(ai.invite_id))::integer AS accepted_count
   FROM ((public.activities a
     LEFT JOIN accepted_invites ai ON ((ai.invite_id = a.item_id)))
     LEFT JOIN public.users u ON ((u.id = a.user_id)))
  WHERE (((a.item_type)::text = 'Invite'::text) AND ((a.action)::text = 'created'::text))
  GROUP BY ((((a.acted_at AT TIME ZONE 'UTC'::text) AT TIME ZONE COALESCE(( SELECT ((ac.settings -> 'core'::text) ->> 'timezone'::text)
           FROM public.app_configurations ac
         LIMIT 1), 'UTC'::text)))::date),
        CASE
            WHEN (u.id IS NULL) THEN NULL::text
            WHEN (u.roles @> '[{"type": "admin"}]'::jsonb) THEN 'admin'::text
            WHEN (u.roles @> '[{"type": "space_moderator"}]'::jsonb) THEN 'space_moderator'::text
            WHEN (u.roles @> '[{"type": "project_folder_moderator"}]'::jsonb) THEN 'project_folder_moderator'::text
            WHEN (u.roles @> '[{"type": "project_moderator"}]'::jsonb) THEN 'project_moderator'::text
            ELSE 'former_staff'::text
        END, COALESCE((((u.email)::text ~* 'citizenlab\.(eu|be|ch|de|nl|co|uk|us|cl|dk|pl)$'::text) OR ((u.email)::text ~* 'govocal\.(com|eu|be|ch|de|nl|co|uk|us|cl|dk|pl)$'::text)), false);


--
-- Name: reporting_official_feedbacks; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.reporting_official_feedbacks AS
 SELECT ofb.id,
    ofb.idea_id AS input_id,
    regexp_replace(COALESCE(NULLIF((ofb.body_multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
           FROM public.app_configurations ac
         LIMIT 1)), ''::text), ( SELECT t.value
           FROM jsonb_each_text(ofb.body_multiloc) t(key, value)
          WHERE (t.value <> ''::text)
          ORDER BY t.key
         LIMIT 1)), '<span[^>]*class="cl-mention-user"[^>]*>(?:[^<]|<(?!/span>))*</span>'::text, '@mention'::text, 'g'::text) AS body,
    COALESCE(NULLIF((ofb.author_multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
           FROM public.app_configurations ac
         LIMIT 1)), ''::text), ( SELECT t.value
           FROM jsonb_each_text(ofb.author_multiloc) t(key, value)
          WHERE (t.value <> ''::text)
          ORDER BY t.key
         LIMIT 1)) AS author,
    ofb.user_id,
    ofb.created_at,
    ofb.updated_at
   FROM (public.official_feedbacks ofb
     JOIN public.ideas i ON ((i.id = ofb.idea_id)))
  WHERE (((i.publication_status)::text = ANY (ARRAY[('submitted'::character varying)::text, ('published'::character varying)::text])) AND (i.deleted_at IS NULL));


--
-- Name: reporting_pageviews; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.reporting_pageviews AS
 SELECT id,
    session_id,
    created_at,
    path,
    project_id,
        CASE
            WHEN (split_part((path)::text, '/'::text, 2) IN ( SELECT jsonb_array_elements_text(((ac.settings -> 'core'::text) -> 'locales'::text)) AS jsonb_array_elements_text
               FROM public.app_configurations ac)) THEN split_part((path)::text, '/'::text, 2)
            ELSE NULL::text
        END AS locale
   FROM public.impact_tracking_pageviews pv;


--
-- Name: reporting_participants; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.reporting_participants AS
 SELECT participant_id AS id,
    (max((user_id)::text))::uuid AS user_id,
    min(contributed_at) AS created_at,
    bool_and((user_id IS NULL)) AS anonymous
   FROM public.reporting_contributions c
  GROUP BY participant_id;


--
-- Name: reporting_phases; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.reporting_phases AS
 SELECT id,
    project_id,
    COALESCE(NULLIF((title_multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
           FROM public.app_configurations ac
         LIMIT 1)), ''::text), ( SELECT t.value
           FROM jsonb_each_text(ph.title_multiloc) t(key, value)
          WHERE (t.value <> ''::text)
          ORDER BY t.key
         LIMIT 1)) AS title,
    title_multiloc,
    start_at,
    end_at,
    participation_method,
    created_at,
        CASE
            WHEN ((participation_method)::text = 'voting'::text) THEN baskets_count
            ELSE 0
        END AS online_voters_count,
        CASE
            WHEN ((participation_method)::text = 'voting'::text) THEN COALESCE(manual_voters_amount, 0)
            ELSE 0
        END AS offline_voters_count,
        CASE
            WHEN ((participation_method)::text = 'voting'::text) THEN manual_voters_last_updated_at
            ELSE NULL::timestamp without time zone
        END AS offline_voters_updated_at,
    ( SELECT count(DISTINCT COALESCE((s.user_id)::text, (s.monthly_user_hash)::text)) AS count
           FROM (public.impact_tracking_pageviews pv
             JOIN public.impact_tracking_sessions s ON ((s.id = pv.session_id)))
          WHERE ((pv.project_id = ph.project_id) AND (pv.created_at >= ph.start_at) AND ((ph.end_at IS NULL) OR (pv.created_at < ph.end_at)))) AS visitors_count,
    ( SELECT count(DISTINCT COALESCE((s.user_id)::text, (s.monthly_user_hash)::text)) AS count
           FROM (public.impact_tracking_pageviews pv
             JOIN public.impact_tracking_sessions s ON ((s.id = pv.session_id)))
          WHERE ((pv.project_id = ph.project_id) AND (pv.created_at >= ph.start_at) AND ((ph.end_at IS NULL) OR (pv.created_at < ph.end_at)) AND ((s.highest_role IS NULL) OR ((s.highest_role)::text = 'user'::text)))) AS non_staff_visitors_count
   FROM public.phases ph;


--
-- Name: reporting_projects; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.reporting_projects AS
 SELECT p.id,
    COALESCE(NULLIF((p.title_multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
           FROM public.app_configurations ac
         LIMIT 1)), ''::text), ( SELECT t.value
           FROM jsonb_each_text(p.title_multiloc) t(key, value)
          WHERE (t.value <> ''::text)
          ORDER BY t.key
         LIMIT 1)) AS title,
    p.title_multiloc,
    ap.publication_status,
    phase_bounds.start_at,
    phase_bounds.end_at,
    folder_ap.publication_id AS folder_id,
    p.hidden,
    p.listed,
    p.visible_to,
    ap.first_published_at,
    p.created_at,
    COALESCE(NULLIF((f.title_multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
           FROM public.app_configurations ac
         LIMIT 1)), ''::text), ( SELECT t.value
           FROM jsonb_each_text(f.title_multiloc) t(key, value)
          WHERE (t.value <> ''::text)
          ORDER BY t.key
         LIMIT 1)) AS folder_title,
    ARRAY( SELECT COALESCE(NULLIF((gt.title_multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
                   FROM public.app_configurations ac
                 LIMIT 1)), ''::text), ( SELECT t.value
                   FROM jsonb_each_text(gt.title_multiloc) t(key, value)
                  WHERE (t.value <> ''::text)
                  ORDER BY t.key
                 LIMIT 1)) AS "coalesce"
           FROM public.global_topics gt
          WHERE (EXISTS ( SELECT 1
                   FROM public.projects_global_topics pgt
                  WHERE ((pgt.project_id = p.id) AND (pgt.global_topic_id = gt.id))))
          ORDER BY gt.ordering) AS topics,
    ARRAY( SELECT COALESCE(NULLIF((a.title_multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
                   FROM public.app_configurations ac
                 LIMIT 1)), ''::text), ( SELECT t.value
                   FROM jsonb_each_text(a.title_multiloc) t(key, value)
                  WHERE (t.value <> ''::text)
                  ORDER BY t.key
                 LIMIT 1)) AS "coalesce"
           FROM public.areas a
          WHERE (p.include_all_areas OR (EXISTS ( SELECT 1
                   FROM public.areas_projects ap2
                  WHERE ((ap2.project_id = p.id) AND (ap2.area_id = a.id)))))
          ORDER BY a.ordering) AS areas,
    (ARRAY( SELECT methods.participation_method
           FROM ( SELECT ph.participation_method,
                    min(ph.start_at) AS first_start_at
                   FROM public.phases ph
                  WHERE (ph.project_id = p.id)
                  GROUP BY ph.participation_method) methods
          ORDER BY methods.first_start_at, methods.participation_method))::text[] AS participation_methods
   FROM ((((public.projects p
     LEFT JOIN public.admin_publications ap ON (((ap.publication_id = p.id) AND ((ap.publication_type)::text = 'Project'::text))))
     LEFT JOIN public.admin_publications folder_ap ON ((folder_ap.id = ap.parent_id)))
     LEFT JOIN public.project_folders_folders f ON ((f.id = folder_ap.publication_id)))
     LEFT JOIN ( SELECT ph.project_id,
            min(ph.start_at) AS start_at,
                CASE
                    WHEN bool_or((ph.end_at IS NULL)) THEN NULL::timestamp without time zone
                    ELSE max(ph.end_at)
                END AS end_at
           FROM public.phases ph
          GROUP BY ph.project_id) phase_bounds ON ((phase_bounds.project_id = p.id)));


--
-- Name: reporting_sessions; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.reporting_sessions AS
 SELECT id,
    created_at AS started_at,
    user_id,
    monthly_user_hash AS anonymous_id,
    COALESCE((user_id)::text, (monthly_user_hash)::text) AS visitor_id,
    highest_role,
    device_type AS device,
    referrer,
    browser_name AS browser,
    os_name AS os
   FROM public.impact_tracking_sessions s;


--
-- Name: reporting_platform_baselines; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.reporting_platform_baselines AS
 WITH projects AS (
         SELECT p.id
           FROM public.reporting_projects p
          WHERE (((p.publication_status)::text <> 'draft'::text) AND (NOT p.hidden) AND (p.start_at <= now()))
        ), contributions AS (
         SELECT c.project_id,
            count(DISTINCT c.participant_id) AS participants,
            count(*) AS contributions
           FROM public.reporting_contributions c
          GROUP BY c.project_id
        ), visitors AS (
         SELECT pv.project_id,
            count(DISTINCT s.visitor_id) AS visitors
           FROM (public.reporting_pageviews pv
             JOIN public.reporting_sessions s ON ((s.id = pv.session_id)))
          WHERE ((pv.project_id IS NOT NULL) AND ((s.highest_role IS NULL) OR ((s.highest_role)::text = 'user'::text)))
          GROUP BY pv.project_id
        ), phase_counts AS (
         SELECT ph.project_id,
            count(*) AS phases
           FROM public.reporting_phases ph
          GROUP BY ph.project_id
        ), survey_responses AS (
         SELECT c.phase_id,
            count(*) AS responses
           FROM public.reporting_contributions c
          WHERE ((c.type = 'input'::text) AND ((c.participation_method)::text = 'native_survey'::text))
          GROUP BY c.phase_id
        ), samples AS (
         SELECT 'participants_per_project'::text AS metric,
            p.id AS project_id,
            COALESCE(c.participants, (0)::bigint) AS value
           FROM (projects p
             LEFT JOIN contributions c ON ((c.project_id = p.id)))
        UNION ALL
         SELECT 'contributions_per_project'::text,
            p.id,
            COALESCE(c.contributions, (0)::bigint) AS "coalesce"
           FROM (projects p
             LEFT JOIN contributions c ON ((c.project_id = p.id)))
        UNION ALL
         SELECT 'visitors_per_project'::text,
            p.id,
            COALESCE(v.visitors, (0)::bigint) AS "coalesce"
           FROM (projects p
             LEFT JOIN visitors v ON ((v.project_id = p.id)))
        UNION ALL
         SELECT 'phases_per_project'::text,
            p.id,
            COALESCE(pc.phases, (0)::bigint) AS "coalesce"
           FROM (projects p
             LEFT JOIN phase_counts pc ON ((pc.project_id = p.id)))
        UNION ALL
         SELECT 'online_voters_per_voting_phase'::text,
            ph.project_id,
            COALESCE(ph.online_voters_count, 0) AS "coalesce"
           FROM (public.reporting_phases ph
             JOIN projects p ON ((p.id = ph.project_id)))
          WHERE (((ph.participation_method)::text = 'voting'::text) AND (ph.start_at <= now()))
        UNION ALL
         SELECT 'survey_responses_per_survey_phase'::text,
            ph.project_id,
            COALESCE(sr.responses, (0)::bigint) AS "coalesce"
           FROM ((public.reporting_phases ph
             JOIN projects p ON ((p.id = ph.project_id)))
             LEFT JOIN survey_responses sr ON ((sr.phase_id = ph.id)))
          WHERE (((ph.participation_method)::text = 'native_survey'::text) AND (ph.start_at <= now()))
        )
 SELECT metric,
    percentile_cont((0.5)::double precision) WITHIN GROUP (ORDER BY ((value)::double precision)) AS median,
    (avg(value))::double precision AS mean,
    percentile_cont((0.25)::double precision) WITHIN GROUP (ORDER BY ((value)::double precision)) AS p25,
    percentile_cont((0.75)::double precision) WITHIN GROUP (ORDER BY ((value)::double precision)) AS p75,
    (count(DISTINCT project_id))::integer AS projects_counted
   FROM samples
  GROUP BY metric
 HAVING (count(DISTINCT project_id) >= 5);


--
-- Name: user_custom_fields_representativeness_ref_distributions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_custom_fields_representativeness_ref_distributions (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    custom_field_id uuid NOT NULL,
    distribution jsonb NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    type character varying
);


--
-- Name: reporting_reference_distributions; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.reporting_reference_distributions AS
 WITH current_distributions AS (
         SELECT DISTINCT ON (rd.custom_field_id) rd.id,
            rd.custom_field_id,
            rd.type,
            rd.distribution,
            rd.updated_at
           FROM public.user_custom_fields_representativeness_ref_distributions rd
          ORDER BY rd.custom_field_id, rd.created_at DESC
        )
 SELECT ((d.id || ':'::text) || o.id) AS id,
    q.id AS question_id,
    q.key AS question_key,
        CASE
            WHEN ((q.key)::text = 'domicile'::text) THEN (COALESCE((ar.id)::text, 'outside'::text))::character varying
            ELSE o.key
        END AS answer_value,
    COALESCE(NULLIF((COALESCE(ar.title_multiloc, o.title_multiloc) ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
           FROM public.app_configurations ac
         LIMIT 1)), ''::text), ( SELECT t.value
           FROM jsonb_each_text(COALESCE(ar.title_multiloc, o.title_multiloc)) t(key, value)
          WHERE (t.value <> ''::text)
          ORDER BY t.key
         LIMIT 1)) AS answer_label,
    NULL::integer AS min_age,
    NULL::integer AS max_age,
    (counts.value)::integer AS population_count,
    d.updated_at
   FROM ((((current_distributions d
     JOIN public.custom_fields q ON (((q.id = d.custom_field_id) AND q.enabled)))
     CROSS JOIN LATERAL jsonb_each_text(d.distribution) counts(option_id, value))
     JOIN public.custom_field_options o ON (((o.id)::text = counts.option_id)))
     LEFT JOIN public.areas ar ON ((((q.key)::text = 'domicile'::text) AND (ar.custom_field_option_id = o.id))))
  WHERE ((d.type)::text = 'UserCustomFields::Representativeness::CategoricalDistribution'::text)
UNION ALL
 SELECT ((d.id || ':'::text) || (bin.idx - 1)) AS id,
    q.id AS question_id,
    q.key AS question_key,
    NULL::character varying AS answer_value,
    NULL::text AS answer_label,
    COALESCE((((d.distribution -> 'bins'::text) ->> ((bin.idx - 1))::integer))::integer, 0) AS min_age,
    (((d.distribution -> 'bins'::text) ->> (bin.idx)::integer))::integer AS max_age,
    (bin.count)::integer AS population_count,
    d.updated_at
   FROM ((current_distributions d
     JOIN public.custom_fields q ON (((q.id = d.custom_field_id) AND q.enabled)))
     CROSS JOIN LATERAL jsonb_array_elements_text((d.distribution -> 'counts'::text)) WITH ORDINALITY bin(count, idx))
  WHERE ((d.type)::text = 'UserCustomFields::Representativeness::BinnedDistribution'::text);


--
-- Name: reporting_registrations; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.reporting_registrations AS
 WITH sign_ups AS (
         SELECT DISTINCT ON (a.item_id) a.item_id AS account_id,
            a.acted_at,
            (a.payload ->> 'flow'::text) AS flow,
            (a.payload ->> 'method'::text) AS provider
           FROM public.activities a
          WHERE (((a.item_type)::text = 'User'::text) AND ((a.action)::text = 'created'::text) AND ((a.payload ->> 'flow'::text) IS DISTINCT FROM 'importer'::text))
          ORDER BY a.item_id, a.acted_at
        ), accepted_invitees AS (
         SELECT DISTINCT activities.user_id AS account_id
           FROM public.activities
          WHERE (((activities.item_type)::text = 'Invite'::text) AND ((activities.action)::text = 'accepted'::text) AND (activities.user_id IS NOT NULL))
        ), completed AS (
         SELECT DISTINCT activities.item_id AS account_id
           FROM public.activities
          WHERE (((activities.item_type)::text = 'User'::text) AND ((activities.action)::text = 'completed_registration'::text))
        )
 SELECT (((s.acted_at AT TIME ZONE 'UTC'::text) AT TIME ZONE COALESCE(( SELECT ((ac.settings -> 'core'::text) ->> 'timezone'::text)
           FROM public.app_configurations ac
         LIMIT 1), 'UTC'::text)))::date AS started_date,
        CASE
            WHEN ((s.flow = 'invitation'::text) OR (ai.account_id IS NOT NULL)) THEN 'invitation'::text
            ELSE s.flow
        END AS sign_up_method,
        CASE
            WHEN ((s.flow = 'sso'::text) AND (ai.account_id IS NULL)) THEN s.provider
            ELSE NULL::text
        END AS sso_provider,
    (count(*))::integer AS started_count,
    (count(c.account_id))::integer AS completed_count
   FROM ((sign_ups s
     LEFT JOIN accepted_invitees ai ON ((ai.account_id = s.account_id)))
     LEFT JOIN completed c ON ((c.account_id = s.account_id)))
  GROUP BY ((((s.acted_at AT TIME ZONE 'UTC'::text) AT TIME ZONE COALESCE(( SELECT ((ac.settings -> 'core'::text) ->> 'timezone'::text)
           FROM public.app_configurations ac
         LIMIT 1), 'UTC'::text)))::date),
        CASE
            WHEN ((s.flow = 'invitation'::text) OR (ai.account_id IS NOT NULL)) THEN 'invitation'::text
            ELSE s.flow
        END,
        CASE
            WHEN ((s.flow = 'sso'::text) AND (ai.account_id IS NULL)) THEN s.provider
            ELSE NULL::text
        END;


--
-- Name: reporting_reports; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.reporting_reports AS
 SELECT r.id,
    r.name,
    r.phase_id,
    ph.project_id,
    r.visible,
    r.year,
    r.quarter,
    r.community_monitor,
    r.created_at,
    r.updated_at
   FROM (public.report_builder_reports r
     LEFT JOIN public.phases ph ON ((ph.id = r.phase_id)));


--
-- Name: reporting_staff_activities; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.reporting_staff_activities AS
 WITH tracked_actions(item_type, action, activity) AS (
         VALUES ('Project'::text,'created'::text,'project_created'::text), ('Project'::text,'published'::text,'project_published'::text), ('Project'::text,'changed'::text,'project_changed'::text), ('Project'::text,'deleted'::text,'project_deleted'::text), ('Project'::text,'project_review_requested'::text,'project_review_requested'::text), ('Project'::text,'project_review_approved'::text,'project_review_approved'::text), ('ProjectFolders::Folder'::text,'created'::text,'folder_created'::text), ('ProjectFolders::Folder'::text,'changed'::text,'folder_changed'::text), ('ProjectFolders::Folder'::text,'deleted'::text,'folder_deleted'::text), ('Phase'::text,'created'::text,'phase_created'::text), ('Phase'::text,'changed'::text,'phase_changed'::text), ('Phase'::text,'deleted'::text,'phase_deleted'::text), ('Permission'::text,'changed'::text,'permissions_changed'::text), ('Idea'::text,'changed_status'::text,'input_status_changed'::text), ('Idea'::text,'changed_assignee'::text,'input_assigned'::text), ('OfficialFeedback'::text,'created'::text,'official_feedback_posted'::text), ('InternalComment'::text,'created'::text,'internal_comment_posted'::text), ('Comment'::text,'marked_as_deleted'::text,'comment_removed'::text), ('Moderation::ModerationStatus'::text,'read'::text,'moderation_item_marked_read'::text)
        )
 SELECT (((a.acted_at AT TIME ZONE 'UTC'::text) AT TIME ZONE COALESCE(( SELECT ((ac.settings -> 'core'::text) ->> 'timezone'::text)
           FROM public.app_configurations ac
         LIMIT 1), 'UTC'::text)))::date AS activity_date,
    a.project_id,
        CASE
            WHEN (u.id IS NULL) THEN NULL::text
            WHEN (u.roles @> '[{"type": "admin"}]'::jsonb) THEN 'admin'::text
            WHEN (u.roles @> '[{"type": "space_moderator"}]'::jsonb) THEN 'space_moderator'::text
            WHEN (u.roles @> '[{"type": "project_folder_moderator"}]'::jsonb) THEN 'project_folder_moderator'::text
            WHEN (u.roles @> '[{"type": "project_moderator"}]'::jsonb) THEN 'project_moderator'::text
            ELSE 'former_staff'::text
        END AS role,
    COALESCE((((u.email)::text ~* 'citizenlab\.(eu|be|ch|de|nl|co|uk|us|cl|dk|pl)$'::text) OR ((u.email)::text ~* 'govocal\.(com|eu|be|ch|de|nl|co|uk|us|cl|dk|pl)$'::text)), false) AS govocal_staff,
    t.activity,
    (count(*))::integer AS activity_count
   FROM ((public.activities a
     JOIN tracked_actions t ON (((t.item_type = (a.item_type)::text) AND (t.action = (a.action)::text))))
     LEFT JOIN public.users u ON ((u.id = a.user_id)))
  WHERE (((a.item_type)::text <> 'Comment'::text) OR ((a.payload ->> 'reason_code'::text) IS NOT NULL))
  GROUP BY ((((a.acted_at AT TIME ZONE 'UTC'::text) AT TIME ZONE COALESCE(( SELECT ((ac.settings -> 'core'::text) ->> 'timezone'::text)
           FROM public.app_configurations ac
         LIMIT 1), 'UTC'::text)))::date), a.project_id,
        CASE
            WHEN (u.id IS NULL) THEN NULL::text
            WHEN (u.roles @> '[{"type": "admin"}]'::jsonb) THEN 'admin'::text
            WHEN (u.roles @> '[{"type": "space_moderator"}]'::jsonb) THEN 'space_moderator'::text
            WHEN (u.roles @> '[{"type": "project_folder_moderator"}]'::jsonb) THEN 'project_folder_moderator'::text
            WHEN (u.roles @> '[{"type": "project_moderator"}]'::jsonb) THEN 'project_moderator'::text
            ELSE 'former_staff'::text
        END, COALESCE((((u.email)::text ~* 'citizenlab\.(eu|be|ch|de|nl|co|uk|us|cl|dk|pl)$'::text) OR ((u.email)::text ~* 'govocal\.(com|eu|be|ch|de|nl|co|uk|us|cl|dk|pl)$'::text)), false), t.activity;


--
-- Name: reporting_users; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.reporting_users AS
 SELECT id,
    registration_completed_at AS registered_at,
    created_at,
        CASE
            WHEN (roles @> '[{"type": "admin"}]'::jsonb) THEN 'admin'::text
            WHEN (roles @> '[{"type": "space_moderator"}]'::jsonb) THEN 'space_moderator'::text
            WHEN (roles @> '[{"type": "project_folder_moderator"}]'::jsonb) THEN 'project_folder_moderator'::text
            WHEN (roles @> '[{"type": "project_moderator"}]'::jsonb) THEN 'project_moderator'::text
            ELSE 'user'::text
        END AS highest_role
   FROM public.users u
  WHERE ((registration_completed_at IS NOT NULL) AND ((invite_status IS NULL) OR ((invite_status)::text <> 'pending'::text)) AND ((block_end_at IS NULL) OR (block_end_at < now())));


--
-- Name: reporting_user_question_answers; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.reporting_user_question_answers AS
 SELECT u.id AS user_id,
    q.id AS question_id,
    q.key AS question_key,
    q.input_type AS question_type,
    COALESCE(NULLIF((q.title_multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
           FROM public.app_configurations ac
         LIMIT 1)), ''::text), ( SELECT t.value
           FROM jsonb_each_text(q.title_multiloc) t(key, value)
          WHERE (t.value <> ''::text)
          ORDER BY t.key
         LIMIT 1)) AS question_label,
    (a.value #>> '{}'::text[]) AS answer_value,
    COALESCE(NULLIF((label.multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
           FROM public.app_configurations ac
         LIMIT 1)), ''::text), ( SELECT t.value
           FROM jsonb_each_text(label.multiloc) t(key, value)
          WHERE (t.value <> ''::text)
          ORDER BY t.key
         LIMIT 1)) AS answer_label
   FROM ((((public.reporting_users ru
     JOIN public.users u ON ((u.id = ru.id)))
     JOIN public.custom_fields q ON ((((q.resource_type)::text = 'User'::text) AND q.enabled)))
     JOIN public.custom_field_answers a ON ((((a.answerable_type)::text = 'User'::text) AND (a.answerable_id = u.id) AND ((a.key)::text = (q.key)::text))))
     CROSS JOIN LATERAL ( SELECT
                CASE
                    WHEN (((q.key)::text = 'domicile'::text) AND ((a.value #>> '{}'::text[]) = 'outside'::text)) THEN ( SELECT o.title_multiloc
                       FROM public.custom_field_options o
                      WHERE ((o.custom_field_id = q.id) AND (NOT (EXISTS ( SELECT 1
                               FROM public.areas ar
                              WHERE (ar.custom_field_option_id = o.id)))))
                      ORDER BY o.ordering
                     LIMIT 1)
                    WHEN ((q.key)::text = 'domicile'::text) THEN ( SELECT ar.title_multiloc
                       FROM public.areas ar
                      WHERE ((ar.id)::text = (a.value #>> '{}'::text[])))
                    WHEN ((q.input_type)::text = 'select'::text) THEN ( SELECT o.title_multiloc
                       FROM public.custom_field_options o
                      WHERE ((o.custom_field_id = q.id) AND ((o.key)::text = (a.value #>> '{}'::text[]))))
                    ELSE NULL::jsonb
                END AS multiloc) label)
  WHERE ((q.input_type)::text <> 'multiselect'::text)
UNION ALL
 SELECT u.id AS user_id,
    q.id AS question_id,
    q.key AS question_key,
    q.input_type AS question_type,
    COALESCE(NULLIF((q.title_multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
           FROM public.app_configurations ac
         LIMIT 1)), ''::text), ( SELECT t.value
           FROM jsonb_each_text(q.title_multiloc) t(key, value)
          WHERE (t.value <> ''::text)
          ORDER BY t.key
         LIMIT 1)) AS question_label,
    selected.value AS answer_value,
    COALESCE(NULLIF((o.title_multiloc ->> ( SELECT (((ac.settings -> 'core'::text) -> 'locales'::text) ->> 0)
           FROM public.app_configurations ac
         LIMIT 1)), ''::text), ( SELECT t.value
           FROM jsonb_each_text(o.title_multiloc) t(key, value)
          WHERE (t.value <> ''::text)
          ORDER BY t.key
         LIMIT 1)) AS answer_label
   FROM (((((public.reporting_users ru
     JOIN public.users u ON ((u.id = ru.id)))
     JOIN public.custom_fields q ON ((((q.resource_type)::text = 'User'::text) AND q.enabled AND ((q.input_type)::text = 'multiselect'::text))))
     JOIN public.custom_field_answers a ON ((((a.answerable_type)::text = 'User'::text) AND (a.answerable_id = u.id) AND ((a.key)::text = (q.key)::text))))
     CROSS JOIN LATERAL jsonb_array_elements_text(a.value) selected(value))
     LEFT JOIN public.custom_field_options o ON (((o.custom_field_id = q.id) AND ((o.key)::text = selected.value))))
  WHERE (jsonb_typeof(a.value) = 'array'::text);


--
-- Name: schema_migrations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.schema_migrations (
    version character varying NOT NULL
);


--
-- Name: sms_deliveries; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sms_deliveries (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid,
    campaign_id uuid,
    body text NOT NULL,
    message_sid character varying,
    status character varying NOT NULL,
    error_message character varying,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    segments_count integer
);


--
-- Name: spaces; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.spaces (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    description_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: spam_reports; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.spam_reports (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    spam_reportable_id uuid NOT NULL,
    spam_reportable_type character varying NOT NULL,
    reported_at timestamp without time zone NOT NULL,
    reason_code character varying,
    other_reason character varying,
    user_id uuid,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL
);


--
-- Name: static_page_files; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.static_page_files (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    static_page_id uuid,
    file character varying,
    ordering integer,
    name character varying,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    migrated_file_id uuid,
    migration_skipped_reason character varying
);


--
-- Name: COLUMN static_page_files.migrated_file_id; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.static_page_files.migrated_file_id IS 'References the Files::File record after migration to new file system';


--
-- Name: static_pages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.static_pages (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    title_multiloc jsonb DEFAULT '{}'::jsonb,
    slug character varying,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    code character varying NOT NULL,
    top_info_section_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    banner_enabled boolean DEFAULT false NOT NULL,
    banner_layout character varying DEFAULT 'full_width_banner_layout'::character varying NOT NULL,
    banner_overlay_color character varying,
    banner_overlay_opacity integer,
    banner_cta_button_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    banner_cta_button_type character varying DEFAULT 'no_button'::character varying NOT NULL,
    banner_cta_button_url character varying,
    banner_header_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    banner_subheader_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    top_info_section_enabled boolean DEFAULT false NOT NULL,
    files_section_enabled boolean DEFAULT false NOT NULL,
    projects_enabled boolean DEFAULT false NOT NULL,
    projects_filter_type character varying DEFAULT 'no_filter'::character varying NOT NULL,
    events_widget_enabled boolean DEFAULT false NOT NULL,
    bottom_info_section_enabled boolean DEFAULT false NOT NULL,
    bottom_info_section_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    header_bg character varying,
    project_id uuid
);


--
-- Name: static_pages_global_topics; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.static_pages_global_topics (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    global_topic_id uuid NOT NULL,
    static_page_id uuid NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: static_pages_spaces; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.static_pages_spaces (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    static_page_id uuid NOT NULL,
    space_id uuid NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: surveys_responses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.surveys_responses (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    phase_id uuid NOT NULL,
    survey_service character varying NOT NULL,
    external_survey_id character varying NOT NULL,
    external_response_id character varying NOT NULL,
    user_id uuid,
    started_at timestamp without time zone,
    submitted_at timestamp without time zone NOT NULL,
    answers jsonb DEFAULT '{}'::jsonb,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL
);


--
-- Name: tenants; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tenants (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    name character varying,
    host character varying,
    settings jsonb DEFAULT '{}'::jsonb,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    logo character varying,
    favicon character varying,
    style jsonb DEFAULT '{}'::jsonb,
    deleted_at timestamp without time zone,
    creation_finalized_at timestamp without time zone,
    template_application_started_at timestamp(6) without time zone
);


--
-- Name: text_images; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.text_images (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    imageable_type character varying NOT NULL,
    imageable_id uuid NOT NULL,
    imageable_field character varying,
    image character varying,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    text_reference character varying NOT NULL
);


--
-- Name: verification_verifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.verification_verifications (
    id uuid DEFAULT shared_extensions.gen_random_uuid() NOT NULL,
    user_id uuid,
    method_name character varying NOT NULL,
    hashed_uid character varying NOT NULL,
    active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL
);


--
-- Name: webhooks_deliveries; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.webhooks_deliveries (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    webhooks_subscription_id uuid NOT NULL,
    activity_id uuid NOT NULL,
    event_type character varying NOT NULL,
    status character varying DEFAULT 'pending'::character varying NOT NULL,
    attempts integer DEFAULT 0 NOT NULL,
    response_code integer,
    response_body text,
    error_message text,
    last_attempt_at timestamp(6) without time zone,
    succeeded_at timestamp(6) without time zone,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: webhooks_subscriptions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.webhooks_subscriptions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying NOT NULL,
    url character varying NOT NULL,
    secret_token character varying NOT NULL,
    events jsonb DEFAULT '[]'::jsonb NOT NULL,
    project_id uuid,
    enabled boolean DEFAULT true NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: wise_voice_flags; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.wise_voice_flags (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    flaggable_type character varying NOT NULL,
    flaggable_id uuid NOT NULL,
    role_multiloc jsonb DEFAULT '{}'::jsonb NOT NULL,
    quotes jsonb DEFAULT '[]'::jsonb NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL
);


--
-- Name: que_jobs id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.que_jobs ALTER COLUMN id SET DEFAULT nextval('public.que_jobs_id_seq'::regclass);


--
-- Name: activities activities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.activities
    ADD CONSTRAINT activities_pkey PRIMARY KEY (id);


--
-- Name: admin_publications admin_publications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_publications
    ADD CONSTRAINT admin_publications_pkey PRIMARY KEY (id);


--
-- Name: ai_assistant_conversations ai_assistant_conversations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ai_assistant_conversations
    ADD CONSTRAINT ai_assistant_conversations_pkey PRIMARY KEY (id);


--
-- Name: ai_assistant_messages ai_assistant_messages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ai_assistant_messages
    ADD CONSTRAINT ai_assistant_messages_pkey PRIMARY KEY (id);


--
-- Name: ai_assistant_runs ai_assistant_runs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ai_assistant_runs
    ADD CONSTRAINT ai_assistant_runs_pkey PRIMARY KEY (id);


--
-- Name: ai_assistant_tool_calls ai_assistant_tool_calls_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ai_assistant_tool_calls
    ADD CONSTRAINT ai_assistant_tool_calls_pkey PRIMARY KEY (id);


--
-- Name: analysis_additional_custom_fields analysis_analyses_custom_fields_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_additional_custom_fields
    ADD CONSTRAINT analysis_analyses_custom_fields_pkey PRIMARY KEY (id);


--
-- Name: analysis_analyses analysis_analyses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_analyses
    ADD CONSTRAINT analysis_analyses_pkey PRIMARY KEY (id);


--
-- Name: analysis_auto_tag_runs analysis_auto_tag_runs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_auto_tag_runs
    ADD CONSTRAINT analysis_auto_tag_runs_pkey PRIMARY KEY (id);


--
-- Name: analysis_background_tasks analysis_background_tasks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_background_tasks
    ADD CONSTRAINT analysis_background_tasks_pkey PRIMARY KEY (id);


--
-- Name: analysis_chats analysis_chats_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_chats
    ADD CONSTRAINT analysis_chats_pkey PRIMARY KEY (id);


--
-- Name: analysis_comments_summaries analysis_comments_summaries_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_comments_summaries
    ADD CONSTRAINT analysis_comments_summaries_pkey PRIMARY KEY (id);


--
-- Name: analysis_heatmap_cells analysis_heatmap_cells_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_heatmap_cells
    ADD CONSTRAINT analysis_heatmap_cells_pkey PRIMARY KEY (id);


--
-- Name: analysis_insights analysis_insights_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_insights
    ADD CONSTRAINT analysis_insights_pkey PRIMARY KEY (id);


--
-- Name: analysis_moved_taggings analysis_moved_taggings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_moved_taggings
    ADD CONSTRAINT analysis_moved_taggings_pkey PRIMARY KEY (id);


--
-- Name: analysis_questions analysis_questions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_questions
    ADD CONSTRAINT analysis_questions_pkey PRIMARY KEY (id);


--
-- Name: analysis_summaries analysis_summaries_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_summaries
    ADD CONSTRAINT analysis_summaries_pkey PRIMARY KEY (id);


--
-- Name: analysis_taggings analysis_taggings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_taggings
    ADD CONSTRAINT analysis_taggings_pkey PRIMARY KEY (id);


--
-- Name: analysis_tags analysis_tags_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_tags
    ADD CONSTRAINT analysis_tags_pkey PRIMARY KEY (id);


--
-- Name: analytics_dimension_dates analytics_dimension_dates_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analytics_dimension_dates
    ADD CONSTRAINT analytics_dimension_dates_pkey PRIMARY KEY (date);


--
-- Name: analytics_dimension_locales analytics_dimension_locales_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analytics_dimension_locales
    ADD CONSTRAINT analytics_dimension_locales_pkey PRIMARY KEY (id);


--
-- Name: analytics_dimension_referrer_types analytics_dimension_referrer_types_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analytics_dimension_referrer_types
    ADD CONSTRAINT analytics_dimension_referrer_types_pkey PRIMARY KEY (id);


--
-- Name: analytics_dimension_types analytics_dimension_types_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analytics_dimension_types
    ADD CONSTRAINT analytics_dimension_types_pkey PRIMARY KEY (id);


--
-- Name: analytics_fact_visits analytics_fact_visits_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analytics_fact_visits
    ADD CONSTRAINT analytics_fact_visits_pkey PRIMARY KEY (id);


--
-- Name: app_configurations app_configurations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.app_configurations
    ADD CONSTRAINT app_configurations_pkey PRIMARY KEY (id);


--
-- Name: ar_internal_metadata ar_internal_metadata_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ar_internal_metadata
    ADD CONSTRAINT ar_internal_metadata_pkey PRIMARY KEY (key);


--
-- Name: areas areas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.areas
    ADD CONSTRAINT areas_pkey PRIMARY KEY (id);


--
-- Name: areas_projects areas_projects_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.areas_projects
    ADD CONSTRAINT areas_projects_pkey PRIMARY KEY (id);


--
-- Name: areas_static_pages areas_static_pages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.areas_static_pages
    ADD CONSTRAINT areas_static_pages_pkey PRIMARY KEY (id);


--
-- Name: authoring_assistance_responses authoring_assistance_responses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.authoring_assistance_responses
    ADD CONSTRAINT authoring_assistance_responses_pkey PRIMARY KEY (id);


--
-- Name: baskets_ideas baskets_ideas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.baskets_ideas
    ADD CONSTRAINT baskets_ideas_pkey PRIMARY KEY (id);


--
-- Name: baskets baskets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.baskets
    ADD CONSTRAINT baskets_pkey PRIMARY KEY (id);


--
-- Name: claim_tokens claim_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.claim_tokens
    ADD CONSTRAINT claim_tokens_pkey PRIMARY KEY (id);


--
-- Name: comments comments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.comments
    ADD CONSTRAINT comments_pkey PRIMARY KEY (id);


--
-- Name: common_passwords common_passwords_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.common_passwords
    ADD CONSTRAINT common_passwords_pkey PRIMARY KEY (id);


--
-- Name: confirmations confirmations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.confirmations
    ADD CONSTRAINT confirmations_pkey PRIMARY KEY (id);


--
-- Name: content_builder_custom_block_versions content_builder_custom_block_versions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_builder_custom_block_versions
    ADD CONSTRAINT content_builder_custom_block_versions_pkey PRIMARY KEY (id);


--
-- Name: content_builder_custom_blocks content_builder_custom_blocks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_builder_custom_blocks
    ADD CONSTRAINT content_builder_custom_blocks_pkey PRIMARY KEY (id);


--
-- Name: content_builder_layout_images content_builder_layout_images_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_builder_layout_images
    ADD CONSTRAINT content_builder_layout_images_pkey PRIMARY KEY (id);


--
-- Name: content_builder_layouts content_builder_layouts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_builder_layouts
    ADD CONSTRAINT content_builder_layouts_pkey PRIMARY KEY (id);


--
-- Name: content_builder_query_snapshots content_builder_query_snapshots_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_builder_query_snapshots
    ADD CONSTRAINT content_builder_query_snapshots_pkey PRIMARY KEY (id);


--
-- Name: cosponsorships cosponsorships_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cosponsorships
    ADD CONSTRAINT cosponsorships_pkey PRIMARY KEY (id);


--
-- Name: custom_field_answers custom_field_answers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.custom_field_answers
    ADD CONSTRAINT custom_field_answers_pkey PRIMARY KEY (id);


--
-- Name: custom_field_bins custom_field_bins_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.custom_field_bins
    ADD CONSTRAINT custom_field_bins_pkey PRIMARY KEY (id);


--
-- Name: custom_field_matrix_statements custom_field_matrix_statements_field_id_ordering_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.custom_field_matrix_statements
    ADD CONSTRAINT custom_field_matrix_statements_field_id_ordering_unique UNIQUE (custom_field_id, ordering) DEFERRABLE;


--
-- Name: custom_field_matrix_statements custom_field_matrix_statements_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.custom_field_matrix_statements
    ADD CONSTRAINT custom_field_matrix_statements_pkey PRIMARY KEY (id);


--
-- Name: custom_field_option_images custom_field_option_images_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.custom_field_option_images
    ADD CONSTRAINT custom_field_option_images_pkey PRIMARY KEY (id);


--
-- Name: custom_field_options custom_field_options_field_id_ordering_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.custom_field_options
    ADD CONSTRAINT custom_field_options_field_id_ordering_unique UNIQUE (custom_field_id, ordering) DEFERRABLE;


--
-- Name: custom_field_options custom_field_options_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.custom_field_options
    ADD CONSTRAINT custom_field_options_pkey PRIMARY KEY (id);


--
-- Name: custom_fields custom_fields_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.custom_fields
    ADD CONSTRAINT custom_fields_pkey PRIMARY KEY (id);


--
-- Name: custom_fields custom_fields_resource_id_ordering_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.custom_fields
    ADD CONSTRAINT custom_fields_resource_id_ordering_unique UNIQUE (resource_id, ordering) DEFERRABLE;


--
-- Name: custom_forms custom_forms_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.custom_forms
    ADD CONSTRAINT custom_forms_pkey PRIMARY KEY (id);


--
-- Name: default_input_topics default_input_topics_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.default_input_topics
    ADD CONSTRAINT default_input_topics_pkey PRIMARY KEY (id);


--
-- Name: email_bans email_bans_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_bans
    ADD CONSTRAINT email_bans_pkey PRIMARY KEY (id);


--
-- Name: email_campaigns_campaign_email_commands email_campaigns_campaign_email_commands_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_campaigns_campaign_email_commands
    ADD CONSTRAINT email_campaigns_campaign_email_commands_pkey PRIMARY KEY (id);


--
-- Name: email_campaigns_campaigns_groups email_campaigns_campaigns_groups_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_campaigns_campaigns_groups
    ADD CONSTRAINT email_campaigns_campaigns_groups_pkey PRIMARY KEY (id);


--
-- Name: email_campaigns_campaigns email_campaigns_campaigns_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_campaigns_campaigns
    ADD CONSTRAINT email_campaigns_campaigns_pkey PRIMARY KEY (id);


--
-- Name: email_campaigns_consents email_campaigns_consents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_campaigns_consents
    ADD CONSTRAINT email_campaigns_consents_pkey PRIMARY KEY (id);


--
-- Name: email_campaigns_deliveries email_campaigns_deliveries_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_campaigns_deliveries
    ADD CONSTRAINT email_campaigns_deliveries_pkey PRIMARY KEY (id);


--
-- Name: email_campaigns_examples email_campaigns_examples_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_campaigns_examples
    ADD CONSTRAINT email_campaigns_examples_pkey PRIMARY KEY (id);


--
-- Name: email_campaigns_unsubscription_tokens email_campaigns_unsubscription_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_campaigns_unsubscription_tokens
    ADD CONSTRAINT email_campaigns_unsubscription_tokens_pkey PRIMARY KEY (id);


--
-- Name: embeddings_similarities embeddings_similarities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.embeddings_similarities
    ADD CONSTRAINT embeddings_similarities_pkey PRIMARY KEY (id);


--
-- Name: event_files event_files_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.event_files
    ADD CONSTRAINT event_files_pkey PRIMARY KEY (id);


--
-- Name: event_images event_images_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.event_images
    ADD CONSTRAINT event_images_pkey PRIMARY KEY (id);


--
-- Name: events_attendances events_attendances_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events_attendances
    ADD CONSTRAINT events_attendances_pkey PRIMARY KEY (id);


--
-- Name: events events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT events_pkey PRIMARY KEY (id);


--
-- Name: experiments experiments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.experiments
    ADD CONSTRAINT experiments_pkey PRIMARY KEY (id);


--
-- Name: export_result_files export_result_files_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.export_result_files
    ADD CONSTRAINT export_result_files_pkey PRIMARY KEY (id);


--
-- Name: file_attachments file_attachments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.file_attachments
    ADD CONSTRAINT file_attachments_pkey PRIMARY KEY (id);


--
-- Name: files files_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.files
    ADD CONSTRAINT files_pkey PRIMARY KEY (id);


--
-- Name: files_previews files_previews_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.files_previews
    ADD CONSTRAINT files_previews_pkey PRIMARY KEY (id);


--
-- Name: files_projects files_projects_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.files_projects
    ADD CONSTRAINT files_projects_pkey PRIMARY KEY (id);


--
-- Name: files_transcripts files_transcripts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.files_transcripts
    ADD CONSTRAINT files_transcripts_pkey PRIMARY KEY (id);


--
-- Name: flag_inappropriate_content_inappropriate_content_flags flag_inappropriate_content_inappropriate_content_flags_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.flag_inappropriate_content_inappropriate_content_flags
    ADD CONSTRAINT flag_inappropriate_content_inappropriate_content_flags_pkey PRIMARY KEY (id);


--
-- Name: followers followers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.followers
    ADD CONSTRAINT followers_pkey PRIMARY KEY (id);


--
-- Name: form_logic_condition_options form_logic_condition_options_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.form_logic_condition_options
    ADD CONSTRAINT form_logic_condition_options_pkey PRIMARY KEY (id);


--
-- Name: form_logic_conditions form_logic_conditions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.form_logic_conditions
    ADD CONSTRAINT form_logic_conditions_pkey PRIMARY KEY (id);


--
-- Name: form_logic_rules form_logic_rules_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.form_logic_rules
    ADD CONSTRAINT form_logic_rules_pkey PRIMARY KEY (id);


--
-- Name: global_topics global_topics_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.global_topics
    ADD CONSTRAINT global_topics_pkey PRIMARY KEY (id);


--
-- Name: groups_permissions groups_permissions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.groups_permissions
    ADD CONSTRAINT groups_permissions_pkey PRIMARY KEY (id);


--
-- Name: groups groups_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.groups
    ADD CONSTRAINT groups_pkey PRIMARY KEY (id);


--
-- Name: groups_projects groups_projects_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.groups_projects
    ADD CONSTRAINT groups_projects_pkey PRIMARY KEY (id);


--
-- Name: idea_answer_edits idea_answer_edits_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.idea_answer_edits
    ADD CONSTRAINT idea_answer_edits_pkey PRIMARY KEY (id);


--
-- Name: idea_exposures idea_exposures_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.idea_exposures
    ADD CONSTRAINT idea_exposures_pkey PRIMARY KEY (id);


--
-- Name: idea_files idea_files_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.idea_files
    ADD CONSTRAINT idea_files_pkey PRIMARY KEY (id);


--
-- Name: idea_images idea_images_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.idea_images
    ADD CONSTRAINT idea_images_pkey PRIMARY KEY (id);


--
-- Name: idea_import_files idea_import_files_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.idea_import_files
    ADD CONSTRAINT idea_import_files_pkey PRIMARY KEY (id);


--
-- Name: idea_imports idea_imports_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.idea_imports
    ADD CONSTRAINT idea_imports_pkey PRIMARY KEY (id);


--
-- Name: idea_relations idea_relations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.idea_relations
    ADD CONSTRAINT idea_relations_pkey PRIMARY KEY (id);


--
-- Name: idea_spam_checks idea_spam_checks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.idea_spam_checks
    ADD CONSTRAINT idea_spam_checks_pkey PRIMARY KEY (id);


--
-- Name: idea_statuses idea_statuses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.idea_statuses
    ADD CONSTRAINT idea_statuses_pkey PRIMARY KEY (id);


--
-- Name: ideas_input_topics ideas_input_topics_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ideas_input_topics
    ADD CONSTRAINT ideas_input_topics_pkey PRIMARY KEY (id);


--
-- Name: ideas_phases ideas_phases_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ideas_phases
    ADD CONSTRAINT ideas_phases_pkey PRIMARY KEY (id);


--
-- Name: ideas ideas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ideas
    ADD CONSTRAINT ideas_pkey PRIMARY KEY (id);


--
-- Name: identities identities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.identities
    ADD CONSTRAINT identities_pkey PRIMARY KEY (id);


--
-- Name: impact_tracking_pageviews impact_tracking_pageviews_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.impact_tracking_pageviews
    ADD CONSTRAINT impact_tracking_pageviews_pkey PRIMARY KEY (id);


--
-- Name: impact_tracking_salts impact_tracking_salts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.impact_tracking_salts
    ADD CONSTRAINT impact_tracking_salts_pkey PRIMARY KEY (id);


--
-- Name: impact_tracking_sessions impact_tracking_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.impact_tracking_sessions
    ADD CONSTRAINT impact_tracking_sessions_pkey PRIMARY KEY (id);


--
-- Name: input_review_items input_review_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.input_review_items
    ADD CONSTRAINT input_review_items_pkey PRIMARY KEY (id);


--
-- Name: input_topics input_topics_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.input_topics
    ADD CONSTRAINT input_topics_pkey PRIMARY KEY (id);


--
-- Name: internal_comments internal_comments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.internal_comments
    ADD CONSTRAINT internal_comments_pkey PRIMARY KEY (id);


--
-- Name: invites_imports invites_imports_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invites_imports
    ADD CONSTRAINT invites_imports_pkey PRIMARY KEY (id);


--
-- Name: invites invites_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invites
    ADD CONSTRAINT invites_pkey PRIMARY KEY (id);


--
-- Name: jobs_trackers jobs_trackers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.jobs_trackers
    ADD CONSTRAINT jobs_trackers_pkey PRIMARY KEY (id);


--
-- Name: machine_translations_machine_translations machine_translations_machine_translations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.machine_translations_machine_translations
    ADD CONSTRAINT machine_translations_machine_translations_pkey PRIMARY KEY (id);


--
-- Name: maps_layers maps_layers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.maps_layers
    ADD CONSTRAINT maps_layers_pkey PRIMARY KEY (id);


--
-- Name: maps_map_configs maps_map_configs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.maps_map_configs
    ADD CONSTRAINT maps_map_configs_pkey PRIMARY KEY (id);


--
-- Name: memberships memberships_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.memberships
    ADD CONSTRAINT memberships_pkey PRIMARY KEY (id);


--
-- Name: ai_assistant_messages message_has_an_audience; Type: CHECK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE public.ai_assistant_messages
    ADD CONSTRAINT message_has_an_audience CHECK ((displayed OR replayed)) NOT VALID;


--
-- Name: moderation_moderation_statuses moderation_statuses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.moderation_moderation_statuses
    ADD CONSTRAINT moderation_statuses_pkey PRIMARY KEY (id);


--
-- Name: nav_bar_items nav_bar_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nav_bar_items
    ADD CONSTRAINT nav_bar_items_pkey PRIMARY KEY (id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: oauth_access_grants oauth_access_grants_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.oauth_access_grants
    ADD CONSTRAINT oauth_access_grants_pkey PRIMARY KEY (id);


--
-- Name: oauth_access_tokens oauth_access_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.oauth_access_tokens
    ADD CONSTRAINT oauth_access_tokens_pkey PRIMARY KEY (id);


--
-- Name: oauth_applications oauth_applications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.oauth_applications
    ADD CONSTRAINT oauth_applications_pkey PRIMARY KEY (id);


--
-- Name: official_feedbacks official_feedbacks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.official_feedbacks
    ADD CONSTRAINT official_feedbacks_pkey PRIMARY KEY (id);


--
-- Name: onboarding_campaign_dismissals onboarding_campaign_dismissals_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.onboarding_campaign_dismissals
    ADD CONSTRAINT onboarding_campaign_dismissals_pkey PRIMARY KEY (id);


--
-- Name: static_page_files page_files_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.static_page_files
    ADD CONSTRAINT page_files_pkey PRIMARY KEY (id);


--
-- Name: static_pages pages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.static_pages
    ADD CONSTRAINT pages_pkey PRIMARY KEY (id);


--
-- Name: participation_locations participation_locations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.participation_locations
    ADD CONSTRAINT participation_locations_pkey PRIMARY KEY (id);


--
-- Name: permissions_custom_fields permissions_custom_fields_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.permissions_custom_fields
    ADD CONSTRAINT permissions_custom_fields_pkey PRIMARY KEY (id);


--
-- Name: permissions permissions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.permissions
    ADD CONSTRAINT permissions_pkey PRIMARY KEY (id);


--
-- Name: phase_files phase_files_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.phase_files
    ADD CONSTRAINT phase_files_pkey PRIMARY KEY (id);


--
-- Name: phases phases_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.phases
    ADD CONSTRAINT phases_pkey PRIMARY KEY (id);


--
-- Name: phases phases_start_before_end; Type: CHECK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE public.phases
    ADD CONSTRAINT phases_start_before_end CHECK (((start_at IS NULL) OR (end_at IS NULL) OR (start_at < end_at))) NOT VALID;


--
-- Name: polls_options polls_options_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.polls_options
    ADD CONSTRAINT polls_options_pkey PRIMARY KEY (id);


--
-- Name: polls_questions polls_questions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.polls_questions
    ADD CONSTRAINT polls_questions_pkey PRIMARY KEY (id);


--
-- Name: polls_response_options polls_response_options_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.polls_response_options
    ADD CONSTRAINT polls_response_options_pkey PRIMARY KEY (id);


--
-- Name: polls_responses polls_responses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.polls_responses
    ADD CONSTRAINT polls_responses_pkey PRIMARY KEY (id);


--
-- Name: project_files project_files_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_files
    ADD CONSTRAINT project_files_pkey PRIMARY KEY (id);


--
-- Name: project_folders_files project_folder_files_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_folders_files
    ADD CONSTRAINT project_folder_files_pkey PRIMARY KEY (id);


--
-- Name: project_folders_images project_folder_images_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_folders_images
    ADD CONSTRAINT project_folder_images_pkey PRIMARY KEY (id);


--
-- Name: project_folders_folders project_folders_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_folders_folders
    ADD CONSTRAINT project_folders_pkey PRIMARY KEY (id);


--
-- Name: project_images project_images_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_images
    ADD CONSTRAINT project_images_pkey PRIMARY KEY (id);


--
-- Name: project_imports project_imports_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_imports
    ADD CONSTRAINT project_imports_pkey PRIMARY KEY (id);


--
-- Name: project_reviews project_reviews_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_reviews
    ADD CONSTRAINT project_reviews_pkey PRIMARY KEY (id);


--
-- Name: projects_global_topics projects_global_topics_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.projects_global_topics
    ADD CONSTRAINT projects_global_topics_pkey PRIMARY KEY (id);


--
-- Name: projects projects_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.projects
    ADD CONSTRAINT projects_pkey PRIMARY KEY (id);


--
-- Name: public_api_api_clients public_api_api_clients_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.public_api_api_clients
    ADD CONSTRAINT public_api_api_clients_pkey PRIMARY KEY (id);


--
-- Name: pulse_checks pulse_checks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pulse_checks
    ADD CONSTRAINT pulse_checks_pkey PRIMARY KEY (id);


--
-- Name: que_jobs que_jobs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.que_jobs
    ADD CONSTRAINT que_jobs_pkey PRIMARY KEY (id);


--
-- Name: que_lockers que_lockers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.que_lockers
    ADD CONSTRAINT que_lockers_pkey PRIMARY KEY (pid);


--
-- Name: que_values que_values_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.que_values
    ADD CONSTRAINT que_values_pkey PRIMARY KEY (key);


--
-- Name: report_builder_published_graph_data_units report_builder_published_graph_data_units_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.report_builder_published_graph_data_units
    ADD CONSTRAINT report_builder_published_graph_data_units_pkey PRIMARY KEY (id);


--
-- Name: report_builder_reports report_builder_reports_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.report_builder_reports
    ADD CONSTRAINT report_builder_reports_pkey PRIMARY KEY (id);


--
-- Name: admin_publications scheduled_fields_both_or_neither; Type: CHECK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE public.admin_publications
    ADD CONSTRAINT scheduled_fields_both_or_neither CHECK (((scheduled_status IS NULL) = (scheduled_at IS NULL))) NOT VALID;


--
-- Name: schema_migrations schema_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.schema_migrations
    ADD CONSTRAINT schema_migrations_pkey PRIMARY KEY (version);


--
-- Name: sms_deliveries sms_deliveries_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sms_deliveries
    ADD CONSTRAINT sms_deliveries_pkey PRIMARY KEY (id);


--
-- Name: spaces spaces_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.spaces
    ADD CONSTRAINT spaces_pkey PRIMARY KEY (id);


--
-- Name: spam_reports spam_reports_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.spam_reports
    ADD CONSTRAINT spam_reports_pkey PRIMARY KEY (id);


--
-- Name: static_pages_global_topics static_pages_global_topics_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.static_pages_global_topics
    ADD CONSTRAINT static_pages_global_topics_pkey PRIMARY KEY (id);


--
-- Name: static_pages_spaces static_pages_spaces_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.static_pages_spaces
    ADD CONSTRAINT static_pages_spaces_pkey PRIMARY KEY (id);


--
-- Name: surveys_responses surveys_responses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.surveys_responses
    ADD CONSTRAINT surveys_responses_pkey PRIMARY KEY (id);


--
-- Name: tenants tenants_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tenants
    ADD CONSTRAINT tenants_pkey PRIMARY KEY (id);


--
-- Name: text_images text_images_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.text_images
    ADD CONSTRAINT text_images_pkey PRIMARY KEY (id);


--
-- Name: user_custom_fields_representativeness_ref_distributions user_custom_fields_representativeness_ref_distributions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_custom_fields_representativeness_ref_distributions
    ADD CONSTRAINT user_custom_fields_representativeness_ref_distributions_pkey PRIMARY KEY (id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: id_id_card_lookup_id_cards verification_id_cards_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.id_id_card_lookup_id_cards
    ADD CONSTRAINT verification_id_cards_pkey PRIMARY KEY (id);


--
-- Name: verification_verifications verification_verifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.verification_verifications
    ADD CONSTRAINT verification_verifications_pkey PRIMARY KEY (id);


--
-- Name: volunteering_causes volunteering_causes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.volunteering_causes
    ADD CONSTRAINT volunteering_causes_pkey PRIMARY KEY (id);


--
-- Name: volunteering_volunteers volunteering_volunteers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.volunteering_volunteers
    ADD CONSTRAINT volunteering_volunteers_pkey PRIMARY KEY (id);


--
-- Name: reactions votes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reactions
    ADD CONSTRAINT votes_pkey PRIMARY KEY (id);


--
-- Name: webhooks_deliveries webhooks_deliveries_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.webhooks_deliveries
    ADD CONSTRAINT webhooks_deliveries_pkey PRIMARY KEY (id);


--
-- Name: webhooks_subscriptions webhooks_subscriptions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.webhooks_subscriptions
    ADD CONSTRAINT webhooks_subscriptions_pkey PRIMARY KEY (id);


--
-- Name: wise_voice_flags wise_voice_flags_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wise_voice_flags
    ADD CONSTRAINT wise_voice_flags_pkey PRIMARY KEY (id);


--
-- Name: i_analytics_dim_locales_fact_visits_on_locale_and_visit_ids; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX i_analytics_dim_locales_fact_visits_on_locale_and_visit_ids ON public.analytics_dimension_locales_fact_visits USING btree (dimension_locale_id, fact_visit_id);


--
-- Name: i_analytics_dim_projects_fact_visits_on_project_and_visit_ids; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX i_analytics_dim_projects_fact_visits_on_project_and_visit_ids ON public.analytics_dimension_projects_fact_visits USING btree (dimension_project_id, fact_visit_id);


--
-- Name: i_d_referrer_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX i_d_referrer_key ON public.analytics_dimension_referrer_types USING btree (key);


--
-- Name: i_l_v_locale; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX i_l_v_locale ON public.analytics_dimension_locales_fact_visits USING btree (dimension_locale_id);


--
-- Name: i_l_v_visit; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX i_l_v_visit ON public.analytics_dimension_locales_fact_visits USING btree (fact_visit_id);


--
-- Name: i_p_v_project; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX i_p_v_project ON public.analytics_dimension_projects_fact_visits USING btree (dimension_project_id);


--
-- Name: i_p_v_visit; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX i_p_v_visit ON public.analytics_dimension_projects_fact_visits USING btree (fact_visit_id);


--
-- Name: i_v_first_action; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX i_v_first_action ON public.analytics_fact_visits USING btree (dimension_date_first_action_id);


--
-- Name: i_v_last_action; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX i_v_last_action ON public.analytics_fact_visits USING btree (dimension_date_last_action_id);


--
-- Name: i_v_matomo_visit; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX i_v_matomo_visit ON public.analytics_fact_visits USING btree (matomo_visit_id);


--
-- Name: i_v_referrer_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX i_v_referrer_type ON public.analytics_fact_visits USING btree (dimension_referrer_type_id);


--
-- Name: i_v_timestamp; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX i_v_timestamp ON public.analytics_fact_visits USING btree (matomo_last_action_time);


--
-- Name: i_v_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX i_v_user ON public.analytics_fact_visits USING btree (dimension_user_id);


--
-- Name: idx_on_condition_id_option_id_cebbae9bc8; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX idx_on_condition_id_option_id_cebbae9bc8 ON public.form_logic_condition_options USING btree (condition_id, option_id);


--
-- Name: idx_on_context_type_context_id_root_job_type_d5d424e7c3; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX idx_on_context_type_context_id_root_job_type_d5d424e7c3 ON public.jobs_trackers USING btree (context_type, context_id, root_job_type) WHERE ((root_job_type)::text = 'Files::DescriptionGenerationJob'::text);


--
-- Name: idx_on_webhooks_subscription_id_status_c35145e2df; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_on_webhooks_subscription_id_status_c35145e2df ON public.webhooks_deliveries USING btree (webhooks_subscription_id, status);


--
-- Name: inappropriate_content_flags_flaggable; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX inappropriate_content_flags_flaggable ON public.flag_inappropriate_content_inappropriate_content_flags USING btree (flaggable_id, flaggable_type);


--
-- Name: index_activities_on_acted_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_activities_on_acted_at ON public.activities USING btree (acted_at);


--
-- Name: index_activities_on_action; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_activities_on_action ON public.activities USING btree (action);


--
-- Name: index_activities_on_item_type_and_action; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_activities_on_item_type_and_action ON public.activities USING btree (item_type, action);


--
-- Name: index_activities_on_item_type_and_item_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_activities_on_item_type_and_item_id ON public.activities USING btree (item_type, item_id);


--
-- Name: index_activities_on_project_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_activities_on_project_id ON public.activities USING btree (project_id);


--
-- Name: index_activities_on_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_activities_on_user_id ON public.activities USING btree (user_id);


--
-- Name: index_admin_publications_on_depth; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_admin_publications_on_depth ON public.admin_publications USING btree (depth);


--
-- Name: index_admin_publications_on_lft; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_admin_publications_on_lft ON public.admin_publications USING btree (lft);


--
-- Name: index_admin_publications_on_ordering; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_admin_publications_on_ordering ON public.admin_publications USING btree (ordering);


--
-- Name: index_admin_publications_on_parent_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_admin_publications_on_parent_id ON public.admin_publications USING btree (parent_id);


--
-- Name: index_admin_publications_on_publication_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_admin_publications_on_publication_status ON public.admin_publications USING btree (publication_status);


--
-- Name: index_admin_publications_on_publication_type_and_publication_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_admin_publications_on_publication_type_and_publication_id ON public.admin_publications USING btree (publication_type, publication_id);


--
-- Name: index_admin_publications_on_rgt; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_admin_publications_on_rgt ON public.admin_publications USING btree (rgt);


--
-- Name: index_admin_publications_on_scheduled_by_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_admin_publications_on_scheduled_by_id ON public.admin_publications USING btree (scheduled_by_id);


--
-- Name: index_admin_publications_on_scheduled_transition; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_admin_publications_on_scheduled_transition ON public.admin_publications USING btree (scheduled_at, scheduled_status) WHERE (scheduled_status IS NOT NULL);


--
-- Name: index_ai_assistant_conversations_on_subject; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_ai_assistant_conversations_on_subject ON public.ai_assistant_conversations USING btree (subject_type, subject_id);


--
-- Name: index_ai_assistant_conversations_on_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_ai_assistant_conversations_on_user_id ON public.ai_assistant_conversations USING btree (user_id);


--
-- Name: index_ai_assistant_conversations_shared_on_subject; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_ai_assistant_conversations_shared_on_subject ON public.ai_assistant_conversations USING btree (subject_type, subject_id, surface_key) WHERE (user_id IS NULL);


--
-- Name: index_ai_assistant_messages_on_author_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_ai_assistant_messages_on_author_id ON public.ai_assistant_messages USING btree (author_id);


--
-- Name: index_ai_assistant_messages_on_conversation_id_and_position; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_ai_assistant_messages_on_conversation_id_and_position ON public.ai_assistant_messages USING btree (conversation_id, "position");


--
-- Name: index_ai_assistant_messages_on_run_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_ai_assistant_messages_on_run_id ON public.ai_assistant_messages USING btree (run_id);


--
-- Name: index_ai_assistant_runs_on_conversation_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_ai_assistant_runs_on_conversation_id ON public.ai_assistant_runs USING btree (conversation_id);


--
-- Name: index_ai_assistant_tool_calls_on_decided_by_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_ai_assistant_tool_calls_on_decided_by_id ON public.ai_assistant_tool_calls USING btree (decided_by_id);


--
-- Name: index_ai_assistant_tool_calls_on_message_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_ai_assistant_tool_calls_on_message_id ON public.ai_assistant_tool_calls USING btree (message_id);


--
-- Name: index_analysis_additional_custom_fields_on_analysis_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_analysis_additional_custom_fields_on_analysis_id ON public.analysis_additional_custom_fields USING btree (analysis_id);


--
-- Name: index_analysis_additional_custom_fields_on_custom_field_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_analysis_additional_custom_fields_on_custom_field_id ON public.analysis_additional_custom_fields USING btree (custom_field_id);


--
-- Name: index_analysis_analyses_custom_fields; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_analysis_analyses_custom_fields ON public.analysis_additional_custom_fields USING btree (analysis_id, custom_field_id);


--
-- Name: index_analysis_analyses_on_main_custom_field_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_analysis_analyses_on_main_custom_field_id ON public.analysis_analyses USING btree (main_custom_field_id);


--
-- Name: index_analysis_analyses_on_phase_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_analysis_analyses_on_phase_id ON public.analysis_analyses USING btree (phase_id);


--
-- Name: index_analysis_analyses_on_project_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_analysis_analyses_on_project_id ON public.analysis_analyses USING btree (project_id);


--
-- Name: index_analysis_auto_tag_runs_on_background_task_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_analysis_auto_tag_runs_on_background_task_id ON public.analysis_auto_tag_runs USING btree (background_task_id);


--
-- Name: index_analysis_auto_tag_runs_on_phase_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_analysis_auto_tag_runs_on_phase_id ON public.analysis_auto_tag_runs USING btree (phase_id);


--
-- Name: index_analysis_auto_tag_runs_on_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_analysis_auto_tag_runs_on_user_id ON public.analysis_auto_tag_runs USING btree (user_id);


--
-- Name: index_analysis_background_tasks_on_analysis_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_analysis_background_tasks_on_analysis_id ON public.analysis_background_tasks USING btree (analysis_id);


--
-- Name: index_analysis_chats_on_phase_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_analysis_chats_on_phase_id ON public.analysis_chats USING btree (phase_id);


--
-- Name: index_analysis_chats_on_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_analysis_chats_on_user_id ON public.analysis_chats USING btree (user_id);


--
-- Name: index_analysis_comments_summaries_on_background_task_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_analysis_comments_summaries_on_background_task_id ON public.analysis_comments_summaries USING btree (background_task_id);


--
-- Name: index_analysis_comments_summaries_on_idea_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_analysis_comments_summaries_on_idea_id ON public.analysis_comments_summaries USING btree (idea_id);


--
-- Name: index_analysis_heatmap_cells_on_analysis_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_analysis_heatmap_cells_on_analysis_id ON public.analysis_heatmap_cells USING btree (analysis_id);


--
-- Name: index_analysis_heatmap_cells_on_column; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_analysis_heatmap_cells_on_column ON public.analysis_heatmap_cells USING btree (column_type, column_id);


--
-- Name: index_analysis_heatmap_cells_on_row; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_analysis_heatmap_cells_on_row ON public.analysis_heatmap_cells USING btree (row_type, row_id);


--
-- Name: index_analysis_heatmap_cells_uniqueness; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_analysis_heatmap_cells_uniqueness ON public.analysis_heatmap_cells USING btree (analysis_id, row_id, column_id, unit);


--
-- Name: index_analysis_insights_on_analysis_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_analysis_insights_on_analysis_id ON public.analysis_insights USING btree (analysis_id);


--
-- Name: index_analysis_insights_on_insightable; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_analysis_insights_on_insightable ON public.analysis_insights USING btree (insightable_type, insightable_id);


--
-- Name: index_analysis_moved_taggings_on_analysis_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_analysis_moved_taggings_on_analysis_id ON public.analysis_moved_taggings USING btree (analysis_id);


--
-- Name: index_analysis_moved_taggings_on_custom_field_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_analysis_moved_taggings_on_custom_field_id ON public.analysis_moved_taggings USING btree (custom_field_id);


--
-- Name: index_analysis_moved_taggings_on_ideas_input_topic_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_analysis_moved_taggings_on_ideas_input_topic_id ON public.analysis_moved_taggings USING btree (ideas_input_topic_id);


--
-- Name: index_analysis_moved_taggings_on_tag_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_analysis_moved_taggings_on_tag_id ON public.analysis_moved_taggings USING btree (tag_id);


--
-- Name: index_analysis_questions_on_background_task_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_analysis_questions_on_background_task_id ON public.analysis_questions USING btree (background_task_id);


--
-- Name: index_analysis_questions_on_chat_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_analysis_questions_on_chat_id ON public.analysis_questions USING btree (chat_id);


--
-- Name: index_analysis_summaries_on_background_task_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_analysis_summaries_on_background_task_id ON public.analysis_summaries USING btree (background_task_id);


--
-- Name: index_analysis_taggings_on_input_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_analysis_taggings_on_input_id ON public.analysis_taggings USING btree (input_id);


--
-- Name: index_analysis_taggings_on_tag_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_analysis_taggings_on_tag_id ON public.analysis_taggings USING btree (tag_id);


--
-- Name: index_analysis_taggings_on_tag_id_and_input_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_analysis_taggings_on_tag_id_and_input_id ON public.analysis_taggings USING btree (tag_id, input_id);


--
-- Name: index_analysis_tags_on_analysis_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_analysis_tags_on_analysis_id ON public.analysis_tags USING btree (analysis_id);


--
-- Name: index_analysis_tags_on_analysis_id_and_name; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_analysis_tags_on_analysis_id_and_name ON public.analysis_tags USING btree (analysis_id, name);


--
-- Name: index_analytics_dimension_locales_on_name; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_analytics_dimension_locales_on_name ON public.analytics_dimension_locales USING btree (name);


--
-- Name: index_analytics_dimension_types_on_name_and_parent; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_analytics_dimension_types_on_name_and_parent ON public.analytics_dimension_types USING btree (name, parent) NULLS NOT DISTINCT;


--
-- Name: index_areas_on_custom_field_option_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_areas_on_custom_field_option_id ON public.areas USING btree (custom_field_option_id);


--
-- Name: index_areas_on_include_in_onboarding; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_areas_on_include_in_onboarding ON public.areas USING btree (include_in_onboarding);


--
-- Name: index_areas_on_ordering_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_areas_on_ordering_unique ON public.areas USING btree (ordering);


--
-- Name: index_areas_projects_on_area_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_areas_projects_on_area_id ON public.areas_projects USING btree (area_id);


--
-- Name: index_areas_projects_on_project_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_areas_projects_on_project_id ON public.areas_projects USING btree (project_id);


--
-- Name: index_areas_projects_on_project_id_and_area_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_areas_projects_on_project_id_and_area_id ON public.areas_projects USING btree (project_id, area_id);


--
-- Name: index_areas_static_pages_on_area_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_areas_static_pages_on_area_id ON public.areas_static_pages USING btree (area_id);


--
-- Name: index_areas_static_pages_on_static_page_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_areas_static_pages_on_static_page_id ON public.areas_static_pages USING btree (static_page_id);


--
-- Name: index_authoring_assistance_responses_on_idea_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_authoring_assistance_responses_on_idea_id ON public.authoring_assistance_responses USING btree (idea_id);


--
-- Name: index_baskets_ideas_on_basket_id_and_idea_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_baskets_ideas_on_basket_id_and_idea_id ON public.baskets_ideas USING btree (basket_id, idea_id);


--
-- Name: index_baskets_ideas_on_idea_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_baskets_ideas_on_idea_id ON public.baskets_ideas USING btree (idea_id);


--
-- Name: index_baskets_on_phase_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_baskets_on_phase_id ON public.baskets USING btree (phase_id);


--
-- Name: index_baskets_on_submitted_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_baskets_on_submitted_at ON public.baskets USING btree (submitted_at);


--
-- Name: index_baskets_on_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_baskets_on_user_id ON public.baskets USING btree (user_id);


--
-- Name: index_baskets_on_user_id_and_phase_id_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_baskets_on_user_id_and_phase_id_unique ON public.baskets USING btree (user_id, phase_id) WHERE (user_id IS NOT NULL);


--
-- Name: index_campaigns_groups; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_campaigns_groups ON public.email_campaigns_campaigns_groups USING btree (campaign_id, group_id);


--
-- Name: index_claim_tokens_on_expires_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_claim_tokens_on_expires_at ON public.claim_tokens USING btree (expires_at);


--
-- Name: index_claim_tokens_on_item_type_and_item_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_claim_tokens_on_item_type_and_item_id ON public.claim_tokens USING btree (item_type, item_id);


--
-- Name: index_claim_tokens_on_pending_claimer_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_claim_tokens_on_pending_claimer_id ON public.claim_tokens USING btree (pending_claimer_id);


--
-- Name: index_claim_tokens_on_token; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_claim_tokens_on_token ON public.claim_tokens USING btree (token);


--
-- Name: index_comments_on_author_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_comments_on_author_id ON public.comments USING btree (author_id);


--
-- Name: index_comments_on_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_comments_on_created_at ON public.comments USING btree (created_at);


--
-- Name: index_comments_on_idea_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_comments_on_idea_id ON public.comments USING btree (idea_id);


--
-- Name: index_comments_on_lft; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_comments_on_lft ON public.comments USING btree (lft);


--
-- Name: index_comments_on_parent_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_comments_on_parent_id ON public.comments USING btree (parent_id);


--
-- Name: index_comments_on_rgt; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_comments_on_rgt ON public.comments USING btree (rgt);


--
-- Name: index_common_passwords_on_password; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_common_passwords_on_password ON public.common_passwords USING btree (password);


--
-- Name: index_confirmations_on_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_confirmations_on_user_id ON public.confirmations USING btree (user_id);


--
-- Name: index_confirmations_on_user_id_and_type; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_confirmations_on_user_id_and_type ON public.confirmations USING btree (user_id, type);


--
-- Name: index_content_builder_custom_block_versions_on_custom_block_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_content_builder_custom_block_versions_on_custom_block_id ON public.content_builder_custom_block_versions USING btree (custom_block_id);


--
-- Name: index_content_builder_custom_blocks_on_created_by_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_content_builder_custom_blocks_on_created_by_id ON public.content_builder_custom_blocks USING btree (created_by_id);


--
-- Name: index_content_builder_layouts_content_buidable_type_id_code; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_content_builder_layouts_content_buidable_type_id_code ON public.content_builder_layouts USING btree (content_buildable_type, content_buildable_id, code);


--
-- Name: index_cosponsorships_on_idea_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_cosponsorships_on_idea_id ON public.cosponsorships USING btree (idea_id);


--
-- Name: index_cosponsorships_on_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_cosponsorships_on_user_id ON public.cosponsorships USING btree (user_id);


--
-- Name: index_custom_block_versions_on_custom_block_id_and_number; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_custom_block_versions_on_custom_block_id_and_number ON public.content_builder_custom_block_versions USING btree (custom_block_id, number);


--
-- Name: index_custom_field_answers_on_answerable_and_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_custom_field_answers_on_answerable_and_key ON public.custom_field_answers USING btree (answerable_type, answerable_id, key);


--
-- Name: index_custom_field_answers_on_custom_field_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_custom_field_answers_on_custom_field_id ON public.custom_field_answers USING btree (custom_field_id);


--
-- Name: index_custom_field_answers_on_key_and_answerable_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_custom_field_answers_on_key_and_answerable_type ON public.custom_field_answers USING btree (key, answerable_type);


--
-- Name: index_custom_field_bins_on_custom_field_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_custom_field_bins_on_custom_field_id ON public.custom_field_bins USING btree (custom_field_id);


--
-- Name: index_custom_field_bins_on_custom_field_option_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_custom_field_bins_on_custom_field_option_id ON public.custom_field_bins USING btree (custom_field_option_id);


--
-- Name: index_custom_field_matrix_statements_on_custom_field_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_custom_field_matrix_statements_on_custom_field_id ON public.custom_field_matrix_statements USING btree (custom_field_id);


--
-- Name: index_custom_field_matrix_statements_on_key; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_custom_field_matrix_statements_on_key ON public.custom_field_matrix_statements USING btree (key);


--
-- Name: index_custom_field_option_images_on_custom_field_option_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_custom_field_option_images_on_custom_field_option_id ON public.custom_field_option_images USING btree (custom_field_option_id);


--
-- Name: index_custom_field_options_on_custom_field_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_custom_field_options_on_custom_field_id ON public.custom_field_options USING btree (custom_field_id);


--
-- Name: index_custom_field_options_on_custom_field_id_and_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_custom_field_options_on_custom_field_id_and_key ON public.custom_field_options USING btree (custom_field_id, key);


--
-- Name: index_custom_fields_on_ordering; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_custom_fields_on_ordering ON public.custom_fields USING btree (ordering) WHERE (resource_id IS NULL);


--
-- Name: index_custom_fields_on_resource_type_and_resource_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_custom_fields_on_resource_type_and_resource_id ON public.custom_fields USING btree (resource_type, resource_id);


--
-- Name: index_custom_forms_on_participation_context; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_custom_forms_on_participation_context ON public.custom_forms USING btree (participation_context_id, participation_context_type);


--
-- Name: index_default_input_topics_on_parent_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_default_input_topics_on_parent_id ON public.default_input_topics USING btree (parent_id);


--
-- Name: index_default_input_topics_on_rgt; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_default_input_topics_on_rgt ON public.default_input_topics USING btree (rgt);


--
-- Name: index_dismissals_on_campaign_name_and_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_dismissals_on_campaign_name_and_user_id ON public.onboarding_campaign_dismissals USING btree (campaign_name, user_id);


--
-- Name: index_email_bans_on_banned_by_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_email_bans_on_banned_by_id ON public.email_bans USING btree (banned_by_id);


--
-- Name: index_email_bans_on_normalized_email_hash; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_email_bans_on_normalized_email_hash ON public.email_bans USING btree (normalized_email_hash);


--
-- Name: index_email_campaigns_campaign_email_commands_on_recipient_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_email_campaigns_campaign_email_commands_on_recipient_id ON public.email_campaigns_campaign_email_commands USING btree (recipient_id);


--
-- Name: index_email_campaigns_campaigns_groups_on_campaign_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_email_campaigns_campaigns_groups_on_campaign_id ON public.email_campaigns_campaigns_groups USING btree (campaign_id);


--
-- Name: index_email_campaigns_campaigns_groups_on_group_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_email_campaigns_campaigns_groups_on_group_id ON public.email_campaigns_campaigns_groups USING btree (group_id);


--
-- Name: index_email_campaigns_campaigns_on_author_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_email_campaigns_campaigns_on_author_id ON public.email_campaigns_campaigns USING btree (author_id);


--
-- Name: index_email_campaigns_campaigns_on_context_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_email_campaigns_campaigns_on_context_id ON public.email_campaigns_campaigns USING btree (context_id);


--
-- Name: index_email_campaigns_campaigns_on_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_email_campaigns_campaigns_on_type ON public.email_campaigns_campaigns USING btree (type);


--
-- Name: index_email_campaigns_consents_on_campaign_type_and_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_email_campaigns_consents_on_campaign_type_and_user_id ON public.email_campaigns_consents USING btree (campaign_type, user_id);


--
-- Name: index_email_campaigns_consents_on_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_email_campaigns_consents_on_user_id ON public.email_campaigns_consents USING btree (user_id);


--
-- Name: index_email_campaigns_deliveries_on_campaign_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_email_campaigns_deliveries_on_campaign_id ON public.email_campaigns_deliveries USING btree (campaign_id);


--
-- Name: index_email_campaigns_deliveries_on_campaign_id_and_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_email_campaigns_deliveries_on_campaign_id_and_user_id ON public.email_campaigns_deliveries USING btree (campaign_id, user_id);


--
-- Name: index_email_campaigns_deliveries_on_sent_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_email_campaigns_deliveries_on_sent_at ON public.email_campaigns_deliveries USING btree (sent_at);


--
-- Name: index_email_campaigns_deliveries_on_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_email_campaigns_deliveries_on_user_id ON public.email_campaigns_deliveries USING btree (user_id);


--
-- Name: index_email_campaigns_examples_on_campaign_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_email_campaigns_examples_on_campaign_id ON public.email_campaigns_examples USING btree (campaign_id);


--
-- Name: index_email_campaigns_examples_on_recipient_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_email_campaigns_examples_on_recipient_id ON public.email_campaigns_examples USING btree (recipient_id);


--
-- Name: index_email_campaigns_unsubscription_tokens_on_token; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_email_campaigns_unsubscription_tokens_on_token ON public.email_campaigns_unsubscription_tokens USING btree (token);


--
-- Name: index_email_campaigns_unsubscription_tokens_on_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_email_campaigns_unsubscription_tokens_on_user_id ON public.email_campaigns_unsubscription_tokens USING btree (user_id);


--
-- Name: index_embeddings_similarities_on_embeddable; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_embeddings_similarities_on_embeddable ON public.embeddings_similarities USING btree (embeddable_type, embeddable_id);


--
-- Name: index_embeddings_similarities_on_embedded_attributes; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_embeddings_similarities_on_embedded_attributes ON public.embeddings_similarities USING btree (embedded_attributes);


--
-- Name: index_embeddings_similarities_on_embedding; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_embeddings_similarities_on_embedding ON public.embeddings_similarities USING hnsw (embedding shared_extensions.vector_cosine_ops);


--
-- Name: index_event_files_on_event_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_event_files_on_event_id ON public.event_files USING btree (event_id);


--
-- Name: index_event_files_on_migrated_file_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_event_files_on_migrated_file_id ON public.event_files USING btree (migrated_file_id);


--
-- Name: index_event_images_on_event_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_event_images_on_event_id ON public.event_images USING btree (event_id);


--
-- Name: index_events_attendances_on_attendee_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_events_attendances_on_attendee_id ON public.events_attendances USING btree (attendee_id);


--
-- Name: index_events_attendances_on_attendee_id_and_event_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_events_attendances_on_attendee_id_and_event_id ON public.events_attendances USING btree (attendee_id, event_id);


--
-- Name: index_events_attendances_on_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_events_attendances_on_created_at ON public.events_attendances USING btree (created_at);


--
-- Name: index_events_attendances_on_event_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_events_attendances_on_event_id ON public.events_attendances USING btree (event_id);


--
-- Name: index_events_attendances_on_updated_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_events_attendances_on_updated_at ON public.events_attendances USING btree (updated_at);


--
-- Name: index_events_on_location_point; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_events_on_location_point ON public.events USING gist (location_point);


--
-- Name: index_events_on_maximum_attendees; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_events_on_maximum_attendees ON public.events USING btree (maximum_attendees);


--
-- Name: index_events_on_project_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_events_on_project_id ON public.events USING btree (project_id);


--
-- Name: index_export_result_files_on_expires_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_export_result_files_on_expires_at ON public.export_result_files USING btree (expires_at);


--
-- Name: index_export_result_files_on_jobs_tracker_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_export_result_files_on_jobs_tracker_id ON public.export_result_files USING btree (jobs_tracker_id);


--
-- Name: index_file_attachments_on_attachable; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_file_attachments_on_attachable ON public.file_attachments USING btree (attachable_type, attachable_id);


--
-- Name: index_file_attachments_on_file_and_attachable; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_file_attachments_on_file_and_attachable ON public.file_attachments USING btree (file_id, attachable_type, attachable_id);


--
-- Name: index_file_attachments_on_file_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_file_attachments_on_file_id ON public.file_attachments USING btree (file_id);


--
-- Name: index_files_on_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_files_on_category ON public.files USING btree (category);


--
-- Name: index_files_on_description_multiloc_text_gin_trgm_ops; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_files_on_description_multiloc_text_gin_trgm_ops ON public.files USING gin (((description_multiloc)::text) shared_extensions.gin_trgm_ops);


--
-- Name: index_files_on_mime_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_files_on_mime_type ON public.files USING btree (mime_type);


--
-- Name: index_files_on_name_gin_trgm; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_files_on_name_gin_trgm ON public.files USING gin (name shared_extensions.gin_trgm_ops);


--
-- Name: index_files_on_size; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_files_on_size ON public.files USING btree (size);


--
-- Name: index_files_on_tsvector; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_files_on_tsvector ON public.files USING gin (tsvector);


--
-- Name: index_files_on_uploader_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_files_on_uploader_id ON public.files USING btree (uploader_id);


--
-- Name: index_files_previews_on_file_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_files_previews_on_file_id ON public.files_previews USING btree (file_id);


--
-- Name: index_files_projects_on_file_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_files_projects_on_file_id ON public.files_projects USING btree (file_id);


--
-- Name: index_files_projects_on_file_id_and_project_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_files_projects_on_file_id_and_project_id ON public.files_projects USING btree (file_id, project_id);


--
-- Name: index_files_projects_on_project_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_files_projects_on_project_id ON public.files_projects USING btree (project_id);


--
-- Name: index_files_transcripts_on_file_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_files_transcripts_on_file_id ON public.files_transcripts USING btree (file_id);


--
-- Name: index_files_transcripts_on_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_files_transcripts_on_status ON public.files_transcripts USING btree (status);


--
-- Name: index_followers_followable_type_id_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_followers_followable_type_id_user_id ON public.followers USING btree (followable_id, followable_type, user_id);


--
-- Name: index_followers_on_followable; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_followers_on_followable ON public.followers USING btree (followable_type, followable_id);


--
-- Name: index_followers_on_followable_id_and_followable_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_followers_on_followable_id_and_followable_type ON public.followers USING btree (followable_id, followable_type);


--
-- Name: index_followers_on_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_followers_on_user_id ON public.followers USING btree (user_id);


--
-- Name: index_form_logic_condition_options_on_option_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_form_logic_condition_options_on_option_id ON public.form_logic_condition_options USING btree (option_id);


--
-- Name: index_form_logic_conditions_on_rule_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_form_logic_conditions_on_rule_id ON public.form_logic_conditions USING btree (rule_id);


--
-- Name: index_form_logic_conditions_on_rule_id_and_position; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_form_logic_conditions_on_rule_id_and_position ON public.form_logic_conditions USING btree (rule_id, "position");


--
-- Name: index_form_logic_conditions_on_source_field_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_form_logic_conditions_on_source_field_id ON public.form_logic_conditions USING btree (source_field_id);


--
-- Name: index_form_logic_rules_on_field_id_and_action_and_position; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_form_logic_rules_on_field_id_and_action_and_position ON public.form_logic_rules USING btree (field_id, action, "position") WHERE (field_id IS NOT NULL);


--
-- Name: index_form_logic_rules_on_form_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_form_logic_rules_on_form_id ON public.form_logic_rules USING btree (form_id);


--
-- Name: index_form_logic_rules_on_page_id_and_position; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_form_logic_rules_on_page_id_and_position ON public.form_logic_rules USING btree (page_id, "position") WHERE (page_id IS NOT NULL);


--
-- Name: index_form_logic_rules_on_target_page_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_form_logic_rules_on_target_page_id ON public.form_logic_rules USING btree (target_page_id);


--
-- Name: index_global_topics_on_include_in_onboarding; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_global_topics_on_include_in_onboarding ON public.global_topics USING btree (include_in_onboarding);


--
-- Name: index_groups_on_slug; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_groups_on_slug ON public.groups USING btree (slug);


--
-- Name: index_groups_permissions_on_group_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_groups_permissions_on_group_id ON public.groups_permissions USING btree (group_id);


--
-- Name: index_groups_permissions_on_permission_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_groups_permissions_on_permission_id ON public.groups_permissions USING btree (permission_id);


--
-- Name: index_groups_projects_on_group_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_groups_projects_on_group_id ON public.groups_projects USING btree (group_id);


--
-- Name: index_groups_projects_on_group_id_and_project_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_groups_projects_on_group_id_and_project_id ON public.groups_projects USING btree (group_id, project_id);


--
-- Name: index_groups_projects_on_project_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_groups_projects_on_project_id ON public.groups_projects USING btree (project_id);


--
-- Name: index_id_id_card_lookup_id_cards_on_hashed_card_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_id_id_card_lookup_id_cards_on_hashed_card_id ON public.id_id_card_lookup_id_cards USING btree (hashed_card_id);


--
-- Name: index_idea_answer_edits_on_idea_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_idea_answer_edits_on_idea_id ON public.idea_answer_edits USING btree (idea_id);


--
-- Name: index_idea_answer_edits_on_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_idea_answer_edits_on_user_id ON public.idea_answer_edits USING btree (user_id);


--
-- Name: index_idea_exposures_on_idea_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_idea_exposures_on_idea_id ON public.idea_exposures USING btree (idea_id);


--
-- Name: index_idea_exposures_on_phase_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_idea_exposures_on_phase_id ON public.idea_exposures USING btree (phase_id);


--
-- Name: index_idea_exposures_on_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_idea_exposures_on_user_id ON public.idea_exposures USING btree (user_id);


--
-- Name: index_idea_exposures_on_visitor_hash; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_idea_exposures_on_visitor_hash ON public.idea_exposures USING btree (visitor_hash);


--
-- Name: index_idea_files_on_idea_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_idea_files_on_idea_id ON public.idea_files USING btree (idea_id);


--
-- Name: index_idea_files_on_migrated_file_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_idea_files_on_migrated_file_id ON public.idea_files USING btree (migrated_file_id);


--
-- Name: index_idea_images_on_idea_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_idea_images_on_idea_id ON public.idea_images USING btree (idea_id);


--
-- Name: index_idea_import_files_on_parent_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_idea_import_files_on_parent_id ON public.idea_import_files USING btree (parent_id);


--
-- Name: index_idea_import_files_on_project_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_idea_import_files_on_project_id ON public.idea_import_files USING btree (project_id);


--
-- Name: index_idea_imports_on_file_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_idea_imports_on_file_id ON public.idea_imports USING btree (file_id);


--
-- Name: index_idea_imports_on_idea_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_idea_imports_on_idea_id ON public.idea_imports USING btree (idea_id);


--
-- Name: index_idea_imports_on_import_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_idea_imports_on_import_user_id ON public.idea_imports USING btree (import_user_id);


--
-- Name: index_idea_relations_on_idea_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_idea_relations_on_idea_id ON public.idea_relations USING btree (idea_id);


--
-- Name: index_idea_relations_on_idea_id_and_related_idea_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_idea_relations_on_idea_id_and_related_idea_id ON public.idea_relations USING btree (idea_id, related_idea_id);


--
-- Name: index_idea_relations_on_related_idea_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_idea_relations_on_related_idea_id ON public.idea_relations USING btree (related_idea_id);


--
-- Name: index_idea_spam_checks_on_idea_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_idea_spam_checks_on_idea_id ON public.idea_spam_checks USING btree (idea_id);


--
-- Name: index_idea_spam_checks_on_text_digest; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_idea_spam_checks_on_text_digest ON public.idea_spam_checks USING btree (text_digest);


--
-- Name: index_ideas_input_topics_on_idea_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_ideas_input_topics_on_idea_id ON public.ideas_input_topics USING btree (idea_id);


--
-- Name: index_ideas_input_topics_on_idea_id_and_input_topic_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_ideas_input_topics_on_idea_id_and_input_topic_id ON public.ideas_input_topics USING btree (idea_id, input_topic_id);


--
-- Name: index_ideas_input_topics_on_input_topic_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_ideas_input_topics_on_input_topic_id ON public.ideas_input_topics USING btree (input_topic_id);


--
-- Name: index_ideas_on_author_hash; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_ideas_on_author_hash ON public.ideas USING btree (author_hash);


--
-- Name: index_ideas_on_author_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_ideas_on_author_id ON public.ideas USING btree (author_id);


--
-- Name: index_ideas_on_body_multiloc; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_ideas_on_body_multiloc ON public.ideas USING gin (body_multiloc);


--
-- Name: index_ideas_on_creation_phase_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_ideas_on_creation_phase_id ON public.ideas USING btree (creation_phase_id);


--
-- Name: index_ideas_on_deleted_by_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_ideas_on_deleted_by_id ON public.ideas USING btree (deleted_by_id);


--
-- Name: index_ideas_on_idea_status_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_ideas_on_idea_status_id ON public.ideas USING btree (idea_status_id);


--
-- Name: index_ideas_on_location_point; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_ideas_on_location_point ON public.ideas USING gist (location_point);


--
-- Name: index_ideas_on_manual_votes_last_updated_by_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_ideas_on_manual_votes_last_updated_by_id ON public.ideas USING btree (manual_votes_last_updated_by_id);


--
-- Name: index_ideas_on_project_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_ideas_on_project_id ON public.ideas USING btree (project_id);


--
-- Name: index_ideas_on_slug; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_ideas_on_slug ON public.ideas USING btree (slug);


--
-- Name: index_ideas_on_title_multiloc; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_ideas_on_title_multiloc ON public.ideas USING gin (title_multiloc);


--
-- Name: index_ideas_phases_on_idea_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_ideas_phases_on_idea_id ON public.ideas_phases USING btree (idea_id);


--
-- Name: index_ideas_phases_on_idea_id_and_phase_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_ideas_phases_on_idea_id_and_phase_id ON public.ideas_phases USING btree (idea_id, phase_id);


--
-- Name: index_ideas_phases_on_phase_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_ideas_phases_on_phase_id ON public.ideas_phases USING btree (phase_id);


--
-- Name: index_ideas_search; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_ideas_search ON public.ideas USING gin (((to_tsvector('simple'::regconfig, COALESCE((title_multiloc)::text, ''::text)) || to_tsvector('simple'::regconfig, COALESCE((body_multiloc)::text, ''::text)))));


--
-- Name: index_identities_on_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_identities_on_user_id ON public.identities USING btree (user_id);


--
-- Name: index_impact_tracking_pageviews_on_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_impact_tracking_pageviews_on_created_at ON public.impact_tracking_pageviews USING btree (created_at);


--
-- Name: index_impact_tracking_pageviews_on_project_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_impact_tracking_pageviews_on_project_id ON public.impact_tracking_pageviews USING btree (project_id);


--
-- Name: index_impact_tracking_pageviews_on_session_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_impact_tracking_pageviews_on_session_id ON public.impact_tracking_pageviews USING btree (session_id);


--
-- Name: index_impact_tracking_sessions_on_highest_role; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_impact_tracking_sessions_on_highest_role ON public.impact_tracking_sessions USING btree (highest_role);


--
-- Name: index_impact_tracking_sessions_on_monthly_user_hash; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_impact_tracking_sessions_on_monthly_user_hash ON public.impact_tracking_sessions USING btree (monthly_user_hash);


--
-- Name: index_impact_tracking_sessions_on_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_impact_tracking_sessions_on_user_id ON public.impact_tracking_sessions USING btree (user_id);


--
-- Name: index_input_review_items_on_phase_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_input_review_items_on_phase_id ON public.input_review_items USING btree (phase_id);


--
-- Name: index_input_topics_on_parent_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_input_topics_on_parent_id ON public.input_topics USING btree (parent_id);


--
-- Name: index_input_topics_on_project_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_input_topics_on_project_id ON public.input_topics USING btree (project_id);


--
-- Name: index_input_topics_on_rgt; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_input_topics_on_rgt ON public.input_topics USING btree (rgt);


--
-- Name: index_internal_comments_on_author_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_internal_comments_on_author_id ON public.internal_comments USING btree (author_id);


--
-- Name: index_internal_comments_on_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_internal_comments_on_created_at ON public.internal_comments USING btree (created_at);


--
-- Name: index_internal_comments_on_idea_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_internal_comments_on_idea_id ON public.internal_comments USING btree (idea_id);


--
-- Name: index_internal_comments_on_lft; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_internal_comments_on_lft ON public.internal_comments USING btree (lft);


--
-- Name: index_internal_comments_on_parent_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_internal_comments_on_parent_id ON public.internal_comments USING btree (parent_id);


--
-- Name: index_internal_comments_on_rgt; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_internal_comments_on_rgt ON public.internal_comments USING btree (rgt);


--
-- Name: index_invites_imports_on_importer_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_invites_imports_on_importer_id ON public.invites_imports USING btree (importer_id);


--
-- Name: index_invites_on_invitee_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_invites_on_invitee_id ON public.invites USING btree (invitee_id);


--
-- Name: index_invites_on_inviter_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_invites_on_inviter_id ON public.invites USING btree (inviter_id);


--
-- Name: index_invites_on_token; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_invites_on_token ON public.invites USING btree (token);


--
-- Name: index_jobs_trackers_on_completed_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_jobs_trackers_on_completed_at ON public.jobs_trackers USING btree (completed_at);


--
-- Name: index_jobs_trackers_on_context; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_jobs_trackers_on_context ON public.jobs_trackers USING btree (context_type, context_id);


--
-- Name: index_jobs_trackers_on_owner_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_jobs_trackers_on_owner_id ON public.jobs_trackers USING btree (owner_id);


--
-- Name: index_jobs_trackers_on_project_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_jobs_trackers_on_project_id ON public.jobs_trackers USING btree (project_id);


--
-- Name: index_jobs_trackers_on_root_job_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_jobs_trackers_on_root_job_id ON public.jobs_trackers USING btree (root_job_id);


--
-- Name: index_jobs_trackers_on_root_job_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_jobs_trackers_on_root_job_type ON public.jobs_trackers USING btree (root_job_type);


--
-- Name: index_maps_layers_on_map_config_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_maps_layers_on_map_config_id ON public.maps_layers USING btree (map_config_id);


--
-- Name: index_maps_map_configs_on_mappable; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_maps_map_configs_on_mappable ON public.maps_map_configs USING btree (mappable_type, mappable_id);


--
-- Name: index_maps_map_configs_on_mappable_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_maps_map_configs_on_mappable_id ON public.maps_map_configs USING btree (mappable_id);


--
-- Name: index_memberships_on_group_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_memberships_on_group_id ON public.memberships USING btree (group_id);


--
-- Name: index_memberships_on_group_id_and_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_memberships_on_group_id_and_user_id ON public.memberships USING btree (group_id, user_id);


--
-- Name: index_memberships_on_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_memberships_on_user_id ON public.memberships USING btree (user_id);


--
-- Name: index_nav_bar_items_on_code; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_nav_bar_items_on_code ON public.nav_bar_items USING btree (code);


--
-- Name: index_nav_bar_items_on_ordering; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_nav_bar_items_on_ordering ON public.nav_bar_items USING btree (ordering);


--
-- Name: index_nav_bar_items_on_parent_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_nav_bar_items_on_parent_id ON public.nav_bar_items USING btree (parent_id);


--
-- Name: index_nav_bar_items_on_project_folder_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_nav_bar_items_on_project_folder_id ON public.nav_bar_items USING btree (project_folder_id);


--
-- Name: index_nav_bar_items_on_project_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_nav_bar_items_on_project_id ON public.nav_bar_items USING btree (project_id);


--
-- Name: index_nav_bar_items_on_static_page_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_nav_bar_items_on_static_page_id ON public.nav_bar_items USING btree (static_page_id);


--
-- Name: index_notifications_on_basket_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_notifications_on_basket_id ON public.notifications USING btree (basket_id);


--
-- Name: index_notifications_on_cosponsorship_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_notifications_on_cosponsorship_id ON public.notifications USING btree (cosponsorship_id);


--
-- Name: index_notifications_on_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_notifications_on_created_at ON public.notifications USING btree (created_at);


--
-- Name: index_notifications_on_idea_status_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_notifications_on_idea_status_id ON public.notifications USING btree (idea_status_id);


--
-- Name: index_notifications_on_inappropriate_content_flag_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_notifications_on_inappropriate_content_flag_id ON public.notifications USING btree (inappropriate_content_flag_id);


--
-- Name: index_notifications_on_initiating_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_notifications_on_initiating_user_id ON public.notifications USING btree (initiating_user_id);


--
-- Name: index_notifications_on_internal_comment_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_notifications_on_internal_comment_id ON public.notifications USING btree (internal_comment_id);


--
-- Name: index_notifications_on_invite_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_notifications_on_invite_id ON public.notifications USING btree (invite_id);


--
-- Name: index_notifications_on_official_feedback_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_notifications_on_official_feedback_id ON public.notifications USING btree (official_feedback_id);


--
-- Name: index_notifications_on_phase_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_notifications_on_phase_id ON public.notifications USING btree (phase_id);


--
-- Name: index_notifications_on_project_review_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_notifications_on_project_review_id ON public.notifications USING btree (project_review_id);


--
-- Name: index_notifications_on_recipient_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_notifications_on_recipient_id ON public.notifications USING btree (recipient_id);


--
-- Name: index_notifications_on_recipient_id_and_read_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_notifications_on_recipient_id_and_read_at ON public.notifications USING btree (recipient_id, read_at);


--
-- Name: index_notifications_on_report_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_notifications_on_report_id ON public.notifications USING btree (report_id);


--
-- Name: index_notifications_on_space_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_notifications_on_space_id ON public.notifications USING btree (space_id);


--
-- Name: index_notifications_on_spam_report_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_notifications_on_spam_report_id ON public.notifications USING btree (spam_report_id);


--
-- Name: index_oauth_access_grants_on_application_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_oauth_access_grants_on_application_id ON public.oauth_access_grants USING btree (application_id);


--
-- Name: index_oauth_access_grants_on_resource_owner_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_oauth_access_grants_on_resource_owner_id ON public.oauth_access_grants USING btree (resource_owner_id);


--
-- Name: index_oauth_access_grants_on_token; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_oauth_access_grants_on_token ON public.oauth_access_grants USING btree (token);


--
-- Name: index_oauth_access_tokens_on_application_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_oauth_access_tokens_on_application_id ON public.oauth_access_tokens USING btree (application_id);


--
-- Name: index_oauth_access_tokens_on_refresh_token; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_oauth_access_tokens_on_refresh_token ON public.oauth_access_tokens USING btree (refresh_token);


--
-- Name: index_oauth_access_tokens_on_resource_owner_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_oauth_access_tokens_on_resource_owner_id ON public.oauth_access_tokens USING btree (resource_owner_id);


--
-- Name: index_oauth_access_tokens_on_token; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_oauth_access_tokens_on_token ON public.oauth_access_tokens USING btree (token);


--
-- Name: index_oauth_applications_on_owner_id_and_owner_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_oauth_applications_on_owner_id_and_owner_type ON public.oauth_applications USING btree (owner_id, owner_type);


--
-- Name: index_oauth_applications_on_uid; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_oauth_applications_on_uid ON public.oauth_applications USING btree (uid);


--
-- Name: index_official_feedbacks_on_idea_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_official_feedbacks_on_idea_id ON public.official_feedbacks USING btree (idea_id);


--
-- Name: index_official_feedbacks_on_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_official_feedbacks_on_user_id ON public.official_feedbacks USING btree (user_id);


--
-- Name: index_onboarding_campaign_dismissals_on_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_onboarding_campaign_dismissals_on_user_id ON public.onboarding_campaign_dismissals USING btree (user_id);


--
-- Name: index_participation_locations_on_trackable; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_participation_locations_on_trackable ON public.participation_locations USING btree (trackable_type, trackable_id);


--
-- Name: index_permission_field; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_permission_field ON public.permissions_custom_fields USING btree (permission_id, custom_field_id);


--
-- Name: index_permissions_custom_fields_on_custom_field_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_permissions_custom_fields_on_custom_field_id ON public.permissions_custom_fields USING btree (custom_field_id);


--
-- Name: index_permissions_custom_fields_on_permission_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_permissions_custom_fields_on_permission_id ON public.permissions_custom_fields USING btree (permission_id);


--
-- Name: index_permissions_on_action; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_permissions_on_action ON public.permissions USING btree (action);


--
-- Name: index_permissions_on_permission_scope_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_permissions_on_permission_scope_id ON public.permissions USING btree (permission_scope_id);


--
-- Name: index_phase_files_on_migrated_file_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_phase_files_on_migrated_file_id ON public.phase_files USING btree (migrated_file_id);


--
-- Name: index_phase_files_on_phase_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_phase_files_on_phase_id ON public.phase_files USING btree (phase_id);


--
-- Name: index_phases_on_manual_voters_last_updated_by_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_phases_on_manual_voters_last_updated_by_id ON public.phases USING btree (manual_voters_last_updated_by_id);


--
-- Name: index_phases_on_project_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_phases_on_project_id ON public.phases USING btree (project_id);


--
-- Name: index_phases_on_start_at_and_end_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_phases_on_start_at_and_end_at ON public.phases USING btree (start_at, end_at);


--
-- Name: index_polls_options_on_question_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_polls_options_on_question_id ON public.polls_options USING btree (question_id);


--
-- Name: index_polls_questions_on_phase_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_polls_questions_on_phase_id ON public.polls_questions USING btree (phase_id);


--
-- Name: index_polls_response_options_on_option_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_polls_response_options_on_option_id ON public.polls_response_options USING btree (option_id);


--
-- Name: index_polls_response_options_on_response_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_polls_response_options_on_response_id ON public.polls_response_options USING btree (response_id);


--
-- Name: index_polls_responses_on_phase_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_polls_responses_on_phase_id ON public.polls_responses USING btree (phase_id);


--
-- Name: index_polls_responses_on_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_polls_responses_on_user_id ON public.polls_responses USING btree (user_id);


--
-- Name: index_project_files_on_migrated_file_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_project_files_on_migrated_file_id ON public.project_files USING btree (migrated_file_id);


--
-- Name: index_project_files_on_project_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_project_files_on_project_id ON public.project_files USING btree (project_id);


--
-- Name: index_project_folders_files_on_migrated_file_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_project_folders_files_on_migrated_file_id ON public.project_folders_files USING btree (migrated_file_id);


--
-- Name: index_project_folders_files_on_project_folder_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_project_folders_files_on_project_folder_id ON public.project_folders_files USING btree (project_folder_id);


--
-- Name: index_project_folders_folders_on_slug; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_project_folders_folders_on_slug ON public.project_folders_folders USING btree (slug);


--
-- Name: index_project_folders_folders_on_space_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_project_folders_folders_on_space_id ON public.project_folders_folders USING btree (space_id);


--
-- Name: index_project_folders_images_on_project_folder_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_project_folders_images_on_project_folder_id ON public.project_folders_images USING btree (project_folder_id);


--
-- Name: index_project_images_on_project_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_project_images_on_project_id ON public.project_images USING btree (project_id);


--
-- Name: index_project_imports_on_import_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_project_imports_on_import_user_id ON public.project_imports USING btree (import_user_id);


--
-- Name: index_project_imports_on_project_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_project_imports_on_project_id ON public.project_imports USING btree (project_id);


--
-- Name: index_project_reviews_on_project_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_project_reviews_on_project_id ON public.project_reviews USING btree (project_id);


--
-- Name: index_project_reviews_on_requester_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_project_reviews_on_requester_id ON public.project_reviews USING btree (requester_id);


--
-- Name: index_project_reviews_on_reviewer_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_project_reviews_on_reviewer_id ON public.project_reviews USING btree (reviewer_id);


--
-- Name: index_projects_global_topics_on_global_topic_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_projects_global_topics_on_global_topic_id ON public.projects_global_topics USING btree (global_topic_id);


--
-- Name: index_projects_global_topics_on_project_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_projects_global_topics_on_project_id ON public.projects_global_topics USING btree (project_id);


--
-- Name: index_projects_on_slug; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_projects_on_slug ON public.projects USING btree (slug);


--
-- Name: index_projects_on_space_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_projects_on_space_id ON public.projects USING btree (space_id);


--
-- Name: index_pulse_checks_on_key_and_subject; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_pulse_checks_on_key_and_subject ON public.pulse_checks USING btree (key, subject_type, subject_id) WHERE (subject_id IS NOT NULL);


--
-- Name: index_pulse_checks_on_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_pulse_checks_on_user_id ON public.pulse_checks USING btree (user_id);


--
-- Name: index_query_snapshots_on_layout_id_and_query_hash; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_query_snapshots_on_layout_id_and_query_hash ON public.content_builder_query_snapshots USING btree (layout_id, query_hash);


--
-- Name: index_reactions_on_reactable_type_and_reactable_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_reactions_on_reactable_type_and_reactable_id ON public.reactions USING btree (reactable_type, reactable_id);


--
-- Name: index_reactions_on_reactable_type_and_reactable_id_and_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_reactions_on_reactable_type_and_reactable_id_and_user_id ON public.reactions USING btree (reactable_type, reactable_id, user_id);


--
-- Name: index_reactions_on_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_reactions_on_user_id ON public.reactions USING btree (user_id);


--
-- Name: index_report_builder_reports_on_name; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_report_builder_reports_on_name ON public.report_builder_reports USING btree (name);


--
-- Name: index_report_builder_reports_on_name_tsvector; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_report_builder_reports_on_name_tsvector ON public.report_builder_reports USING gin (name_tsvector);


--
-- Name: index_report_builder_reports_on_owner_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_report_builder_reports_on_owner_id ON public.report_builder_reports USING btree (owner_id);


--
-- Name: index_report_builder_reports_on_phase_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_report_builder_reports_on_phase_id ON public.report_builder_reports USING btree (phase_id);


--
-- Name: index_report_builder_reports_on_project_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_report_builder_reports_on_project_id ON public.report_builder_reports USING btree (project_id);


--
-- Name: index_sms_deliveries_on_campaign_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_sms_deliveries_on_campaign_id ON public.sms_deliveries USING btree (campaign_id);


--
-- Name: index_sms_deliveries_on_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_sms_deliveries_on_status ON public.sms_deliveries USING btree (status);


--
-- Name: index_sms_deliveries_on_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_sms_deliveries_on_user_id ON public.sms_deliveries USING btree (user_id);


--
-- Name: index_spam_reports_on_reported_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_spam_reports_on_reported_at ON public.spam_reports USING btree (reported_at);


--
-- Name: index_spam_reports_on_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_spam_reports_on_user_id ON public.spam_reports USING btree (user_id);


--
-- Name: index_static_page_files_on_migrated_file_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_static_page_files_on_migrated_file_id ON public.static_page_files USING btree (migrated_file_id);


--
-- Name: index_static_page_files_on_static_page_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_static_page_files_on_static_page_id ON public.static_page_files USING btree (static_page_id);


--
-- Name: index_static_pages_global_topics_on_global_topic_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_static_pages_global_topics_on_global_topic_id ON public.static_pages_global_topics USING btree (global_topic_id);


--
-- Name: index_static_pages_global_topics_on_static_page_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_static_pages_global_topics_on_static_page_id ON public.static_pages_global_topics USING btree (static_page_id);


--
-- Name: index_static_pages_on_code; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_static_pages_on_code ON public.static_pages USING btree (code);


--
-- Name: index_static_pages_on_project_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_static_pages_on_project_id ON public.static_pages USING btree (project_id);


--
-- Name: index_static_pages_on_slug; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_static_pages_on_slug ON public.static_pages USING btree (slug);


--
-- Name: index_static_pages_spaces_on_space_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_static_pages_spaces_on_space_id ON public.static_pages_spaces USING btree (space_id);


--
-- Name: index_static_pages_spaces_on_static_page_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_static_pages_spaces_on_static_page_id ON public.static_pages_spaces USING btree (static_page_id);


--
-- Name: index_static_pages_spaces_on_static_page_id_and_space_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_static_pages_spaces_on_static_page_id_and_space_id ON public.static_pages_spaces USING btree (static_page_id, space_id);


--
-- Name: index_surveys_responses_on_phase_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_surveys_responses_on_phase_id ON public.surveys_responses USING btree (phase_id);


--
-- Name: index_surveys_responses_on_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_surveys_responses_on_user_id ON public.surveys_responses USING btree (user_id);


--
-- Name: index_tenants_on_creation_finalized_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_tenants_on_creation_finalized_at ON public.tenants USING btree (creation_finalized_at);


--
-- Name: index_tenants_on_deleted_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_tenants_on_deleted_at ON public.tenants USING btree (deleted_at);


--
-- Name: index_tenants_on_host; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_tenants_on_host ON public.tenants USING btree (host);


--
-- Name: index_ucf_representativeness_ref_distributions_on_custom_field; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_ucf_representativeness_ref_distributions_on_custom_field ON public.user_custom_fields_representativeness_ref_distributions USING btree (custom_field_id);


--
-- Name: index_users_on_email; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_users_on_email ON public.users USING btree (email);


--
-- Name: index_users_on_email_bounced_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_users_on_email_bounced_at ON public.users USING btree (email_bounced_at) WHERE (email_bounced_at IS NOT NULL);


--
-- Name: index_users_on_phone; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_users_on_phone ON public.users USING btree (phone) WHERE (phone IS NOT NULL);


--
-- Name: index_users_on_registration_completed_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_users_on_registration_completed_at ON public.users USING btree (registration_completed_at);


--
-- Name: index_users_on_roles; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_users_on_roles ON public.users USING gin (roles);


--
-- Name: index_users_on_slug; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_users_on_slug ON public.users USING btree (slug);


--
-- Name: index_users_on_token_expiry_key; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_users_on_token_expiry_key ON public.users USING btree (token_expiry_key);


--
-- Name: index_users_on_unique_code; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_users_on_unique_code ON public.users USING btree (unique_code);


--
-- Name: index_verification_verifications_on_hashed_uid; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_verification_verifications_on_hashed_uid ON public.verification_verifications USING btree (hashed_uid);


--
-- Name: index_verification_verifications_on_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_verification_verifications_on_user_id ON public.verification_verifications USING btree (user_id);


--
-- Name: index_volunteering_causes_on_ordering; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_volunteering_causes_on_ordering ON public.volunteering_causes USING btree (ordering);


--
-- Name: index_volunteering_causes_on_phase_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_volunteering_causes_on_phase_id ON public.volunteering_causes USING btree (phase_id);


--
-- Name: index_volunteering_volunteers_on_cause_id_and_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_volunteering_volunteers_on_cause_id_and_user_id ON public.volunteering_volunteers USING btree (cause_id, user_id);


--
-- Name: index_volunteering_volunteers_on_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_volunteering_volunteers_on_user_id ON public.volunteering_volunteers USING btree (user_id);


--
-- Name: index_webhooks_deliveries_on_activity_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_webhooks_deliveries_on_activity_id ON public.webhooks_deliveries USING btree (activity_id);


--
-- Name: index_webhooks_deliveries_on_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_webhooks_deliveries_on_created_at ON public.webhooks_deliveries USING btree (created_at);


--
-- Name: index_webhooks_deliveries_on_status_and_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_webhooks_deliveries_on_status_and_created_at ON public.webhooks_deliveries USING btree (status, created_at);


--
-- Name: index_webhooks_deliveries_on_webhooks_subscription_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_webhooks_deliveries_on_webhooks_subscription_id ON public.webhooks_deliveries USING btree (webhooks_subscription_id);


--
-- Name: index_webhooks_subscriptions_on_enabled; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_webhooks_subscriptions_on_enabled ON public.webhooks_subscriptions USING btree (enabled);


--
-- Name: index_webhooks_subscriptions_on_events; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_webhooks_subscriptions_on_events ON public.webhooks_subscriptions USING gin (events);


--
-- Name: index_webhooks_subscriptions_on_project_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_webhooks_subscriptions_on_project_id ON public.webhooks_subscriptions USING btree (project_id);


--
-- Name: index_wise_voice_flags_on_flaggable; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_wise_voice_flags_on_flaggable ON public.wise_voice_flags USING btree (flaggable_type, flaggable_id);


--
-- Name: machine_translations_lookup; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX machine_translations_lookup ON public.machine_translations_machine_translations USING btree (translatable_id, translatable_type, attribute_name, locale_to);


--
-- Name: machine_translations_translatable; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX machine_translations_translatable ON public.machine_translations_machine_translations USING btree (translatable_id, translatable_type);


--
-- Name: moderation_statuses_moderatable; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX moderation_statuses_moderatable ON public.moderation_moderation_statuses USING btree (moderatable_type, moderatable_id);


--
-- Name: que_jobs_args_gin_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX que_jobs_args_gin_idx ON public.que_jobs USING gin (args jsonb_path_ops);


--
-- Name: que_jobs_data_gin_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX que_jobs_data_gin_idx ON public.que_jobs USING gin (data jsonb_path_ops);


--
-- Name: que_jobs_kwargs_gin_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX que_jobs_kwargs_gin_idx ON public.que_jobs USING gin (kwargs jsonb_path_ops);


--
-- Name: que_poll_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX que_poll_idx ON public.que_jobs USING btree (job_schema_version, queue, priority, run_at, id) WHERE ((finished_at IS NULL) AND (expired_at IS NULL));


--
-- Name: report_builder_published_data_units_report_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX report_builder_published_data_units_report_id_idx ON public.report_builder_published_graph_data_units USING btree (report_id);


--
-- Name: spam_reportable_index; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX spam_reportable_index ON public.spam_reports USING btree (spam_reportable_type, spam_reportable_id);


--
-- Name: users_unique_lower_email_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX users_unique_lower_email_idx ON public.users USING btree (lower((email)::text));


--
-- Name: que_jobs que_job_notify; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER que_job_notify AFTER INSERT ON public.que_jobs FOR EACH ROW EXECUTE FUNCTION public.que_job_notify();


--
-- Name: que_jobs que_state_notify; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER que_state_notify AFTER INSERT OR DELETE OR UPDATE ON public.que_jobs FOR EACH ROW EXECUTE FUNCTION public.que_state_notify();


--
-- Name: analytics_dimension_locales_fact_visits fk_rails_00698f2e02; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analytics_dimension_locales_fact_visits
    ADD CONSTRAINT fk_rails_00698f2e02 FOREIGN KEY (dimension_locale_id) REFERENCES public.analytics_dimension_locales(id);


--
-- Name: ai_assistant_runs fk_rails_0106f3c346; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ai_assistant_runs
    ADD CONSTRAINT fk_rails_0106f3c346 FOREIGN KEY (conversation_id) REFERENCES public.ai_assistant_conversations(id) ON DELETE CASCADE;


--
-- Name: claim_tokens fk_rails_0176970569; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.claim_tokens
    ADD CONSTRAINT fk_rails_0176970569 FOREIGN KEY (pending_claimer_id) REFERENCES public.users(id);


--
-- Name: form_logic_conditions fk_rails_033474890c; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.form_logic_conditions
    ADD CONSTRAINT fk_rails_033474890c FOREIGN KEY (source_field_id) REFERENCES public.custom_fields(id) ON DELETE RESTRICT;


--
-- Name: events fk_rails_0434b48643; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT fk_rails_0434b48643 FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: internal_comments fk_rails_04be8cf6ba; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.internal_comments
    ADD CONSTRAINT fk_rails_04be8cf6ba FOREIGN KEY (idea_id) REFERENCES public.ideas(id);


--
-- Name: analysis_auto_tag_runs fk_rails_062847ae39; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_auto_tag_runs
    ADD CONSTRAINT fk_rails_062847ae39 FOREIGN KEY (background_task_id) REFERENCES public.analysis_background_tasks(id) ON DELETE CASCADE;


--
-- Name: invites fk_rails_06b2d7a3a8; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invites
    ADD CONSTRAINT fk_rails_06b2d7a3a8 FOREIGN KEY (invitee_id) REFERENCES public.users(id);


--
-- Name: project_files fk_rails_092f3b7f98; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_files
    ADD CONSTRAINT fk_rails_092f3b7f98 FOREIGN KEY (migrated_file_id) REFERENCES public.files(id);


--
-- Name: invites fk_rails_0b6ac3e1da; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invites
    ADD CONSTRAINT fk_rails_0b6ac3e1da FOREIGN KEY (inviter_id) REFERENCES public.users(id);


--
-- Name: ideas fk_rails_0e5b472696; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ideas
    ADD CONSTRAINT fk_rails_0e5b472696 FOREIGN KEY (creation_phase_id) REFERENCES public.phases(id);


--
-- Name: notifications fk_rails_111fe5fcc3; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT fk_rails_111fe5fcc3 FOREIGN KEY (report_id) REFERENCES public.report_builder_reports(id);


--
-- Name: spam_reports fk_rails_121f3a2011; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.spam_reports
    ADD CONSTRAINT fk_rails_121f3a2011 FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: analysis_analyses fk_rails_16b3d1e637; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_analyses
    ADD CONSTRAINT fk_rails_16b3d1e637 FOREIGN KEY (main_custom_field_id) REFERENCES public.custom_fields(id);


--
-- Name: analysis_moved_taggings fk_rails_18025af8e7; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_moved_taggings
    ADD CONSTRAINT fk_rails_18025af8e7 FOREIGN KEY (ideas_input_topic_id) REFERENCES public.ideas_input_topics(id) ON DELETE CASCADE;


--
-- Name: input_topics fk_rails_1843964cdc; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.input_topics
    ADD CONSTRAINT fk_rails_1843964cdc FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: areas_static_pages fk_rails_1fc601f42c; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.areas_static_pages
    ADD CONSTRAINT fk_rails_1fc601f42c FOREIGN KEY (area_id) REFERENCES public.areas(id);


--
-- Name: project_images fk_rails_2119c24213; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_images
    ADD CONSTRAINT fk_rails_2119c24213 FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: idea_import_files fk_rails_229b6de93f; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.idea_import_files
    ADD CONSTRAINT fk_rails_229b6de93f FOREIGN KEY (parent_id) REFERENCES public.idea_import_files(id);


--
-- Name: areas_static_pages fk_rails_231f268568; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.areas_static_pages
    ADD CONSTRAINT fk_rails_231f268568 FOREIGN KEY (static_page_id) REFERENCES public.static_pages(id);


--
-- Name: form_logic_condition_options fk_rails_26b6f94abb; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.form_logic_condition_options
    ADD CONSTRAINT fk_rails_26b6f94abb FOREIGN KEY (option_id) REFERENCES public.custom_field_options(id) ON DELETE RESTRICT;


--
-- Name: events_attendances fk_rails_29ccdf5b04; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events_attendances
    ADD CONSTRAINT fk_rails_29ccdf5b04 FOREIGN KEY (attendee_id) REFERENCES public.users(id);


--
-- Name: analysis_chats fk_rails_2a8f407567; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_chats
    ADD CONSTRAINT fk_rails_2a8f407567 FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: analysis_analyses fk_rails_2a92a64a56; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_analyses
    ADD CONSTRAINT fk_rails_2a92a64a56 FOREIGN KEY (phase_id) REFERENCES public.phases(id);


--
-- Name: phases fk_rails_2c74f68dd3; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.phases
    ADD CONSTRAINT fk_rails_2c74f68dd3 FOREIGN KEY (manual_voters_last_updated_by_id) REFERENCES public.users(id);


--
-- Name: cosponsorships fk_rails_2d026b99a2; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cosponsorships
    ADD CONSTRAINT fk_rails_2d026b99a2 FOREIGN KEY (idea_id) REFERENCES public.ideas(id);


--
-- Name: analysis_auto_tag_runs fk_rails_2d452eb6d8; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_auto_tag_runs
    ADD CONSTRAINT fk_rails_2d452eb6d8 FOREIGN KEY (phase_id) REFERENCES public.phases(id) ON DELETE CASCADE;


--
-- Name: report_builder_reports fk_rails_2db74936ca; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.report_builder_reports
    ADD CONSTRAINT fk_rails_2db74936ca FOREIGN KEY (project_id) REFERENCES public.projects(id) NOT VALID;


--
-- Name: admin_publications fk_rails_2de8e52eff; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_publications
    ADD CONSTRAINT fk_rails_2de8e52eff FOREIGN KEY (scheduled_by_id) REFERENCES public.users(id);


--
-- Name: oauth_access_grants fk_rails_330c32d8d9; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.oauth_access_grants
    ADD CONSTRAINT fk_rails_330c32d8d9 FOREIGN KEY (resource_owner_id) REFERENCES public.users(id);


--
-- Name: webhooks_deliveries fk_rails_333f76f79b; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.webhooks_deliveries
    ADD CONSTRAINT fk_rails_333f76f79b FOREIGN KEY (activity_id) REFERENCES public.activities(id) ON DELETE CASCADE;


--
-- Name: volunteering_volunteers fk_rails_33a154a9ba; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.volunteering_volunteers
    ADD CONSTRAINT fk_rails_33a154a9ba FOREIGN KEY (cause_id) REFERENCES public.volunteering_causes(id);


--
-- Name: nav_bar_items fk_rails_34143a680f; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nav_bar_items
    ADD CONSTRAINT fk_rails_34143a680f FOREIGN KEY (static_page_id) REFERENCES public.static_pages(id);


--
-- Name: export_result_files fk_rails_348350e0ea; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.export_result_files
    ADD CONSTRAINT fk_rails_348350e0ea FOREIGN KEY (jobs_tracker_id) REFERENCES public.jobs_trackers(id);


--
-- Name: files fk_rails_34e9f7c7ef; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.files
    ADD CONSTRAINT fk_rails_34e9f7c7ef FOREIGN KEY (uploader_id) REFERENCES public.users(id);


--
-- Name: analysis_comments_summaries fk_rails_37becdebb0; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_comments_summaries
    ADD CONSTRAINT fk_rails_37becdebb0 FOREIGN KEY (background_task_id) REFERENCES public.analysis_background_tasks(id);


--
-- Name: custom_field_option_images fk_rails_3814d72daa; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.custom_field_option_images
    ADD CONSTRAINT fk_rails_3814d72daa FOREIGN KEY (custom_field_option_id) REFERENCES public.custom_field_options(id);


--
-- Name: baskets_ideas fk_rails_39a1b51358; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.baskets_ideas
    ADD CONSTRAINT fk_rails_39a1b51358 FOREIGN KEY (idea_id) REFERENCES public.ideas(id);


--
-- Name: ai_assistant_messages fk_rails_3a3c7671fe; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ai_assistant_messages
    ADD CONSTRAINT fk_rails_3a3c7671fe FOREIGN KEY (run_id) REFERENCES public.ai_assistant_runs(id) ON DELETE SET NULL;


--
-- Name: analysis_analyses fk_rails_3c57357702; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_analyses
    ADD CONSTRAINT fk_rails_3c57357702 FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: followers fk_rails_3d258d3942; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.followers
    ADD CONSTRAINT fk_rails_3d258d3942 FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: ideas fk_rails_42830e8048; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ideas
    ADD CONSTRAINT fk_rails_42830e8048 FOREIGN KEY (deleted_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: email_campaigns_examples fk_rails_465d6356b2; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_campaigns_examples
    ADD CONSTRAINT fk_rails_465d6356b2 FOREIGN KEY (recipient_id) REFERENCES public.users(id);


--
-- Name: notifications fk_rails_46dd2ccfd1; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT fk_rails_46dd2ccfd1 FOREIGN KEY (phase_id) REFERENCES public.phases(id);


--
-- Name: notifications fk_rails_47abdd0847; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT fk_rails_47abdd0847 FOREIGN KEY (project_review_id) REFERENCES public.project_reviews(id);


--
-- Name: form_logic_conditions fk_rails_48503e53ed; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.form_logic_conditions
    ADD CONSTRAINT fk_rails_48503e53ed FOREIGN KEY (rule_id) REFERENCES public.form_logic_rules(id) ON DELETE CASCADE;


--
-- Name: notifications fk_rails_4aea6afa11; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT fk_rails_4aea6afa11 FOREIGN KEY (recipient_id) REFERENCES public.users(id);


--
-- Name: analytics_dimension_projects_fact_visits fk_rails_4ecebb6e8a; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analytics_dimension_projects_fact_visits
    ADD CONSTRAINT fk_rails_4ecebb6e8a FOREIGN KEY (fact_visit_id) REFERENCES public.analytics_fact_visits(id);


--
-- Name: permissions_custom_fields fk_rails_50335fc43f; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.permissions_custom_fields
    ADD CONSTRAINT fk_rails_50335fc43f FOREIGN KEY (custom_field_id) REFERENCES public.custom_fields(id);


--
-- Name: identities fk_rails_5373344100; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.identities
    ADD CONSTRAINT fk_rails_5373344100 FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: notifications fk_rails_5471f55cd6; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT fk_rails_5471f55cd6 FOREIGN KEY (idea_id) REFERENCES public.ideas(id);


--
-- Name: input_review_items fk_rails_54fbdc8796; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.input_review_items
    ADD CONSTRAINT fk_rails_54fbdc8796 FOREIGN KEY (phase_id) REFERENCES public.phases(id) ON DELETE CASCADE;


--
-- Name: idea_exposures fk_rails_55d2ba0ca8; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.idea_exposures
    ADD CONSTRAINT fk_rails_55d2ba0ca8 FOREIGN KEY (phase_id) REFERENCES public.phases(id);


--
-- Name: custom_field_answers fk_rails_56fa027c1d; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.custom_field_answers
    ADD CONSTRAINT fk_rails_56fa027c1d FOREIGN KEY (custom_field_id) REFERENCES public.custom_fields(id) ON DELETE CASCADE;


--
-- Name: notifications fk_rails_575368d182; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT fk_rails_575368d182 FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: event_files fk_rails_577d1fb456; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.event_files
    ADD CONSTRAINT fk_rails_577d1fb456 FOREIGN KEY (migrated_file_id) REFERENCES public.files(id);


--
-- Name: content_builder_custom_blocks fk_rails_59b0c3817e; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_builder_custom_blocks
    ADD CONSTRAINT fk_rails_59b0c3817e FOREIGN KEY (created_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: analysis_auto_tag_runs fk_rails_59d4c051a4; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_auto_tag_runs
    ADD CONSTRAINT fk_rails_59d4c051a4 FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: ideas fk_rails_5ac7668cd3; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ideas
    ADD CONSTRAINT fk_rails_5ac7668cd3 FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: form_logic_condition_options fk_rails_5b48015e2a; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.form_logic_condition_options
    ADD CONSTRAINT fk_rails_5b48015e2a FOREIGN KEY (condition_id) REFERENCES public.form_logic_conditions(id) ON DELETE CASCADE;


--
-- Name: ai_assistant_messages fk_rails_5ce890a954; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ai_assistant_messages
    ADD CONSTRAINT fk_rails_5ce890a954 FOREIGN KEY (conversation_id) REFERENCES public.ai_assistant_conversations(id) ON DELETE CASCADE;


--
-- Name: idea_imports fk_rails_5ea1f11fd5; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.idea_imports
    ADD CONSTRAINT fk_rails_5ea1f11fd5 FOREIGN KEY (import_user_id) REFERENCES public.users(id);


--
-- Name: analysis_taggings fk_rails_604cfbcd8d; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_taggings
    ADD CONSTRAINT fk_rails_604cfbcd8d FOREIGN KEY (input_id) REFERENCES public.ideas(id);


--
-- Name: internal_comments fk_rails_617a7ea994; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.internal_comments
    ADD CONSTRAINT fk_rails_617a7ea994 FOREIGN KEY (author_id) REFERENCES public.users(id);


--
-- Name: idea_imports fk_rails_636c77bdd1; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.idea_imports
    ADD CONSTRAINT fk_rails_636c77bdd1 FOREIGN KEY (file_id) REFERENCES public.idea_import_files(id);


--
-- Name: notifications fk_rails_67be9591a3; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT fk_rails_67be9591a3 FOREIGN KEY (cosponsorship_id) REFERENCES public.cosponsorships(id);


--
-- Name: idea_imports fk_rails_67f00886f9; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.idea_imports
    ADD CONSTRAINT fk_rails_67f00886f9 FOREIGN KEY (idea_id) REFERENCES public.ideas(id);


--
-- Name: report_builder_reports fk_rails_6988c9886e; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.report_builder_reports
    ADD CONSTRAINT fk_rails_6988c9886e FOREIGN KEY (phase_id) REFERENCES public.phases(id);


--
-- Name: analysis_moved_taggings fk_rails_6a32d6f1c4; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_moved_taggings
    ADD CONSTRAINT fk_rails_6a32d6f1c4 FOREIGN KEY (analysis_id) REFERENCES public.analysis_analyses(id) ON DELETE SET NULL;


--
-- Name: ideas fk_rails_6c9ab6d4f8; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ideas
    ADD CONSTRAINT fk_rails_6c9ab6d4f8 FOREIGN KEY (manual_votes_last_updated_by_id) REFERENCES public.users(id);


--
-- Name: content_builder_custom_block_versions fk_rails_6cbdf54e32; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_builder_custom_block_versions
    ADD CONSTRAINT fk_rails_6cbdf54e32 FOREIGN KEY (custom_block_id) REFERENCES public.content_builder_custom_blocks(id) ON DELETE CASCADE;


--
-- Name: ai_assistant_conversations fk_rails_6df1511140; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ai_assistant_conversations
    ADD CONSTRAINT fk_rails_6df1511140 FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: ideas_input_topics fk_rails_6f51315d9b; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ideas_input_topics
    ADD CONSTRAINT fk_rails_6f51315d9b FOREIGN KEY (idea_id) REFERENCES public.ideas(id);


--
-- Name: groups_permissions fk_rails_6fa6389d80; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.groups_permissions
    ADD CONSTRAINT fk_rails_6fa6389d80 FOREIGN KEY (permission_id) REFERENCES public.permissions(id);


--
-- Name: sms_deliveries fk_rails_704e460729; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sms_deliveries
    ADD CONSTRAINT fk_rails_704e460729 FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: email_campaigns_campaigns_groups fk_rails_712f4ad915; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_campaigns_campaigns_groups
    ADD CONSTRAINT fk_rails_712f4ad915 FOREIGN KEY (campaign_id) REFERENCES public.email_campaigns_campaigns(id);


--
-- Name: form_logic_rules fk_rails_71dbc553d6; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.form_logic_rules
    ADD CONSTRAINT fk_rails_71dbc553d6 FOREIGN KEY (page_id) REFERENCES public.custom_fields(id) ON DELETE CASCADE;


--
-- Name: ideas fk_rails_730408dafc; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ideas
    ADD CONSTRAINT fk_rails_730408dafc FOREIGN KEY (idea_status_id) REFERENCES public.idea_statuses(id);


--
-- Name: oauth_access_tokens fk_rails_732cb83ab7; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.oauth_access_tokens
    ADD CONSTRAINT fk_rails_732cb83ab7 FOREIGN KEY (application_id) REFERENCES public.oauth_applications(id);


--
-- Name: groups_projects fk_rails_73e1dee5fd; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.groups_projects
    ADD CONSTRAINT fk_rails_73e1dee5fd FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: analysis_additional_custom_fields fk_rails_74744744a6; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_additional_custom_fields
    ADD CONSTRAINT fk_rails_74744744a6 FOREIGN KEY (analysis_id) REFERENCES public.analysis_analyses(id);


--
-- Name: form_logic_rules fk_rails_74b9b0540c; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.form_logic_rules
    ADD CONSTRAINT fk_rails_74b9b0540c FOREIGN KEY (field_id) REFERENCES public.custom_fields(id) ON DELETE CASCADE;


--
-- Name: analysis_questions fk_rails_74e779db86; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_questions
    ADD CONSTRAINT fk_rails_74e779db86 FOREIGN KEY (background_task_id) REFERENCES public.analysis_background_tasks(id);


--
-- Name: idea_files fk_rails_7768309984; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.idea_files
    ADD CONSTRAINT fk_rails_7768309984 FOREIGN KEY (migrated_file_id) REFERENCES public.files(id);


--
-- Name: nav_bar_items fk_rails_7832d74868; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nav_bar_items
    ADD CONSTRAINT fk_rails_7832d74868 FOREIGN KEY (project_folder_id) REFERENCES public.project_folders_folders(id);


--
-- Name: analysis_heatmap_cells fk_rails_7a39fbbdee; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_heatmap_cells
    ADD CONSTRAINT fk_rails_7a39fbbdee FOREIGN KEY (analysis_id) REFERENCES public.analysis_analyses(id);


--
-- Name: activities fk_rails_7e11bb717f; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.activities
    ADD CONSTRAINT fk_rails_7e11bb717f FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: email_campaigns_campaign_email_commands fk_rails_7f284a4f09; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_campaigns_campaign_email_commands
    ADD CONSTRAINT fk_rails_7f284a4f09 FOREIGN KEY (recipient_id) REFERENCES public.users(id);


--
-- Name: comments fk_rails_7fbb3b1416; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.comments
    ADD CONSTRAINT fk_rails_7fbb3b1416 FOREIGN KEY (idea_id) REFERENCES public.ideas(id);


--
-- Name: polls_response_options fk_rails_80d00e60ae; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.polls_response_options
    ADD CONSTRAINT fk_rails_80d00e60ae FOREIGN KEY (option_id) REFERENCES public.polls_options(id);


--
-- Name: report_builder_reports fk_rails_81137213da; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.report_builder_reports
    ADD CONSTRAINT fk_rails_81137213da FOREIGN KEY (owner_id) REFERENCES public.users(id);


--
-- Name: projects_global_topics fk_rails_812b6d9149; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.projects_global_topics
    ADD CONSTRAINT fk_rails_812b6d9149 FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: notifications fk_rails_81c11ef894; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT fk_rails_81c11ef894 FOREIGN KEY (internal_comment_id) REFERENCES public.internal_comments(id);


--
-- Name: impact_tracking_pageviews fk_rails_82dc979276; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.impact_tracking_pageviews
    ADD CONSTRAINT fk_rails_82dc979276 FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: ideas_phases fk_rails_845d7ca944; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ideas_phases
    ADD CONSTRAINT fk_rails_845d7ca944 FOREIGN KEY (idea_id) REFERENCES public.ideas(id);


--
-- Name: notifications fk_rails_849e0c7eb7; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT fk_rails_849e0c7eb7 FOREIGN KEY (spam_report_id) REFERENCES public.spam_reports(id);


--
-- Name: analysis_additional_custom_fields fk_rails_857115261d; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_additional_custom_fields
    ADD CONSTRAINT fk_rails_857115261d FOREIGN KEY (custom_field_id) REFERENCES public.custom_fields(id);


--
-- Name: email_campaigns_campaigns fk_rails_87e592c9f5; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_campaigns_campaigns
    ADD CONSTRAINT fk_rails_87e592c9f5 FOREIGN KEY (author_id) REFERENCES public.users(id);


--
-- Name: idea_relations fk_rails_8a385cdad7; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.idea_relations
    ADD CONSTRAINT fk_rails_8a385cdad7 FOREIGN KEY (related_idea_id) REFERENCES public.ideas(id);


--
-- Name: static_pages_spaces fk_rails_8c48617ba6; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.static_pages_spaces
    ADD CONSTRAINT fk_rails_8c48617ba6 FOREIGN KEY (static_page_id) REFERENCES public.static_pages(id);


--
-- Name: ai_assistant_messages fk_rails_8cab434751; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ai_assistant_messages
    ADD CONSTRAINT fk_rails_8cab434751 FOREIGN KEY (author_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: user_custom_fields_representativeness_ref_distributions fk_rails_8cabeff294; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_custom_fields_representativeness_ref_distributions
    ADD CONSTRAINT fk_rails_8cabeff294 FOREIGN KEY (custom_field_id) REFERENCES public.custom_fields(id);


--
-- Name: static_pages_global_topics fk_rails_8e3f01dacd; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.static_pages_global_topics
    ADD CONSTRAINT fk_rails_8e3f01dacd FOREIGN KEY (static_page_id) REFERENCES public.static_pages(id);


--
-- Name: phase_files fk_rails_8f9b3b56d6; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.phase_files
    ADD CONSTRAINT fk_rails_8f9b3b56d6 FOREIGN KEY (migrated_file_id) REFERENCES public.files(id);


--
-- Name: areas_projects fk_rails_8fb43a173d; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.areas_projects
    ADD CONSTRAINT fk_rails_8fb43a173d FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: areas fk_rails_901fc7a65b; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.areas
    ADD CONSTRAINT fk_rails_901fc7a65b FOREIGN KEY (custom_field_option_id) REFERENCES public.custom_field_options(id);


--
-- Name: ai_assistant_tool_calls fk_rails_9096d5810e; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ai_assistant_tool_calls
    ADD CONSTRAINT fk_rails_9096d5810e FOREIGN KEY (message_id) REFERENCES public.ai_assistant_messages(id) ON DELETE CASCADE;


--
-- Name: pulse_checks fk_rails_90d5040a30; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pulse_checks
    ADD CONSTRAINT fk_rails_90d5040a30 FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: content_builder_query_snapshots fk_rails_90d94ea8e1; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_builder_query_snapshots
    ADD CONSTRAINT fk_rails_90d94ea8e1 FOREIGN KEY (layout_id) REFERENCES public.content_builder_layouts(id) ON DELETE CASCADE;


--
-- Name: notifications fk_rails_9268535f02; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT fk_rails_9268535f02 FOREIGN KEY (comment_id) REFERENCES public.comments(id);


--
-- Name: static_pages fk_rails_938fbf3a5d; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.static_pages
    ADD CONSTRAINT fk_rails_938fbf3a5d FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: files_transcripts fk_rails_94bf1dac11; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.files_transcripts
    ADD CONSTRAINT fk_rails_94bf1dac11 FOREIGN KEY (file_id) REFERENCES public.files(id);


--
-- Name: notifications fk_rails_97eb4c3a35; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT fk_rails_97eb4c3a35 FOREIGN KEY (invite_id) REFERENCES public.invites(id);


--
-- Name: authoring_assistance_responses fk_rails_98155ccbce; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.authoring_assistance_responses
    ADD CONSTRAINT fk_rails_98155ccbce FOREIGN KEY (idea_id) REFERENCES public.ideas(id);


--
-- Name: memberships fk_rails_99326fb65d; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.memberships
    ADD CONSTRAINT fk_rails_99326fb65d FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: analytics_fact_visits fk_rails_9b5a82cb55; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analytics_fact_visits
    ADD CONSTRAINT fk_rails_9b5a82cb55 FOREIGN KEY (dimension_referrer_type_id) REFERENCES public.analytics_dimension_referrer_types(id);


--
-- Name: event_images fk_rails_9dd6f2f888; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.event_images
    ADD CONSTRAINT fk_rails_9dd6f2f888 FOREIGN KEY (event_id) REFERENCES public.events(id);


--
-- Name: areas_projects fk_rails_9ecfc9d2b9; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.areas_projects
    ADD CONSTRAINT fk_rails_9ecfc9d2b9 FOREIGN KEY (area_id) REFERENCES public.areas(id);


--
-- Name: project_folders_folders fk_rails_9fde33dc89; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_folders_folders
    ADD CONSTRAINT fk_rails_9fde33dc89 FOREIGN KEY (space_id) REFERENCES public.spaces(id);


--
-- Name: idea_spam_checks fk_rails_a07846ebe9; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.idea_spam_checks
    ADD CONSTRAINT fk_rails_a07846ebe9 FOREIGN KEY (idea_id) REFERENCES public.ideas(id) ON DELETE CASCADE;


--
-- Name: nav_bar_items fk_rails_a1b9ed1ddd; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nav_bar_items
    ADD CONSTRAINT fk_rails_a1b9ed1ddd FOREIGN KEY (parent_id) REFERENCES public.nav_bar_items(id);


--
-- Name: notifications fk_rails_a2016447bc; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT fk_rails_a2016447bc FOREIGN KEY (initiating_user_id) REFERENCES public.users(id);


--
-- Name: projects fk_rails_a2246de8b6; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.projects
    ADD CONSTRAINT fk_rails_a2246de8b6 FOREIGN KEY (space_id) REFERENCES public.spaces(id);


--
-- Name: notifications fk_rails_a2cfad997d; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT fk_rails_a2cfad997d FOREIGN KEY (official_feedback_id) REFERENCES public.official_feedbacks(id);


--
-- Name: analytics_fact_visits fk_rails_a34b51c948; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analytics_fact_visits
    ADD CONSTRAINT fk_rails_a34b51c948 FOREIGN KEY (dimension_date_last_action_id) REFERENCES public.analytics_dimension_dates(date);


--
-- Name: webhooks_deliveries fk_rails_a3793c8571; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.webhooks_deliveries
    ADD CONSTRAINT fk_rails_a3793c8571 FOREIGN KEY (webhooks_subscription_id) REFERENCES public.webhooks_subscriptions(id) ON DELETE CASCADE;


--
-- Name: analysis_chats fk_rails_a3a6348fe7; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_chats
    ADD CONSTRAINT fk_rails_a3a6348fe7 FOREIGN KEY (phase_id) REFERENCES public.phases(id) ON DELETE CASCADE;


--
-- Name: groups_permissions fk_rails_a5c3527604; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.groups_permissions
    ADD CONSTRAINT fk_rails_a5c3527604 FOREIGN KEY (group_id) REFERENCES public.groups(id);


--
-- Name: ideas fk_rails_a7a91f1df3; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ideas
    ADD CONSTRAINT fk_rails_a7a91f1df3 FOREIGN KEY (author_id) REFERENCES public.users(id);


--
-- Name: sms_deliveries fk_rails_a7e0804608; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sms_deliveries
    ADD CONSTRAINT fk_rails_a7e0804608 FOREIGN KEY (campaign_id) REFERENCES public.email_campaigns_campaigns(id);


--
-- Name: analytics_fact_visits fk_rails_a9aa810ecf; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analytics_fact_visits
    ADD CONSTRAINT fk_rails_a9aa810ecf FOREIGN KEY (dimension_date_first_action_id) REFERENCES public.analytics_dimension_dates(date);


--
-- Name: memberships fk_rails_aaf389f138; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.memberships
    ADD CONSTRAINT fk_rails_aaf389f138 FOREIGN KEY (group_id) REFERENCES public.groups(id);


--
-- Name: files_previews fk_rails_ab74281536; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.files_previews
    ADD CONSTRAINT fk_rails_ab74281536 FOREIGN KEY (file_id) REFERENCES public.files(id);


--
-- Name: maps_layers fk_rails_abbf8658b2; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.maps_layers
    ADD CONSTRAINT fk_rails_abbf8658b2 FOREIGN KEY (map_config_id) REFERENCES public.maps_map_configs(id);


--
-- Name: project_reviews fk_rails_ac7bc0a42f; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_reviews
    ADD CONSTRAINT fk_rails_ac7bc0a42f FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: idea_exposures fk_rails_ad985054f0; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.idea_exposures
    ADD CONSTRAINT fk_rails_ad985054f0 FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: analysis_tags fk_rails_afc2d02258; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_tags
    ADD CONSTRAINT fk_rails_afc2d02258 FOREIGN KEY (analysis_id) REFERENCES public.analysis_analyses(id);


--
-- Name: phases fk_rails_b0efe660f5; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.phases
    ADD CONSTRAINT fk_rails_b0efe660f5 FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: baskets fk_rails_b3d04c10d5; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.baskets
    ADD CONSTRAINT fk_rails_b3d04c10d5 FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: custom_field_options fk_rails_b48da9e6c7; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.custom_field_options
    ADD CONSTRAINT fk_rails_b48da9e6c7 FOREIGN KEY (custom_field_id) REFERENCES public.custom_fields(id);


--
-- Name: official_feedbacks fk_rails_b4a1624855; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.official_feedbacks
    ADD CONSTRAINT fk_rails_b4a1624855 FOREIGN KEY (idea_id) REFERENCES public.ideas(id);


--
-- Name: oauth_access_grants fk_rails_b4b53e07b8; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.oauth_access_grants
    ADD CONSTRAINT fk_rails_b4b53e07b8 FOREIGN KEY (application_id) REFERENCES public.oauth_applications(id);


--
-- Name: notifications fk_rails_b82ab32ac2; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT fk_rails_b82ab32ac2 FOREIGN KEY (space_id) REFERENCES public.spaces(id);


--
-- Name: notifications fk_rails_b894d506a0; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT fk_rails_b894d506a0 FOREIGN KEY (basket_id) REFERENCES public.baskets(id);


--
-- Name: static_page_files fk_rails_b8d87c000f; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.static_page_files
    ADD CONSTRAINT fk_rails_b8d87c000f FOREIGN KEY (migrated_file_id) REFERENCES public.files(id);


--
-- Name: polls_options fk_rails_bb813b4549; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.polls_options
    ADD CONSTRAINT fk_rails_bb813b4549 FOREIGN KEY (question_id) REFERENCES public.polls_questions(id);


--
-- Name: project_folders_files fk_rails_bc5577641e; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_folders_files
    ADD CONSTRAINT fk_rails_bc5577641e FOREIGN KEY (migrated_file_id) REFERENCES public.files(id);


--
-- Name: ideas_phases fk_rails_bd36415a82; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ideas_phases
    ADD CONSTRAINT fk_rails_bd36415a82 FOREIGN KEY (phase_id) REFERENCES public.phases(id);


--
-- Name: analysis_background_tasks fk_rails_bde9116e72; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_background_tasks
    ADD CONSTRAINT fk_rails_bde9116e72 FOREIGN KEY (analysis_id) REFERENCES public.analysis_analyses(id);


--
-- Name: jobs_trackers fk_rails_bede8fb214; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.jobs_trackers
    ADD CONSTRAINT fk_rails_bede8fb214 FOREIGN KEY (owner_id) REFERENCES public.users(id);


--
-- Name: analysis_moved_taggings fk_rails_c105b9c56a; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_moved_taggings
    ADD CONSTRAINT fk_rails_c105b9c56a FOREIGN KEY (custom_field_id) REFERENCES public.custom_fields(id) ON DELETE SET NULL;


--
-- Name: ideas fk_rails_c32c787647; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ideas
    ADD CONSTRAINT fk_rails_c32c787647 FOREIGN KEY (assignee_id) REFERENCES public.users(id);


--
-- Name: idea_images fk_rails_c349bb4ac3; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.idea_images
    ADD CONSTRAINT fk_rails_c349bb4ac3 FOREIGN KEY (idea_id) REFERENCES public.ideas(id);


--
-- Name: custom_field_matrix_statements fk_rails_c379cdcd80; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.custom_field_matrix_statements
    ADD CONSTRAINT fk_rails_c379cdcd80 FOREIGN KEY (custom_field_id) REFERENCES public.custom_fields(id);


--
-- Name: invites_imports fk_rails_c5f42488d1; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invites_imports
    ADD CONSTRAINT fk_rails_c5f42488d1 FOREIGN KEY (importer_id) REFERENCES public.users(id);


--
-- Name: notifications fk_rails_c76d81b062; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT fk_rails_c76d81b062 FOREIGN KEY (inappropriate_content_flag_id) REFERENCES public.flag_inappropriate_content_inappropriate_content_flags(id);


--
-- Name: email_campaigns_deliveries fk_rails_c87ec11171; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_campaigns_deliveries
    ADD CONSTRAINT fk_rails_c87ec11171 FOREIGN KEY (campaign_id) REFERENCES public.email_campaigns_campaigns(id);


--
-- Name: idea_import_files fk_rails_c93392afae; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.idea_import_files
    ADD CONSTRAINT fk_rails_c93392afae FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: reactions fk_rails_c9b3bef597; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reactions
    ADD CONSTRAINT fk_rails_c9b3bef597 FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: idea_relations fk_rails_cc0f7451f3; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.idea_relations
    ADD CONSTRAINT fk_rails_cc0f7451f3 FOREIGN KEY (idea_id) REFERENCES public.ideas(id);


--
-- Name: analysis_insights fk_rails_cc6c7b26fc; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_insights
    ADD CONSTRAINT fk_rails_cc6c7b26fc FOREIGN KEY (analysis_id) REFERENCES public.analysis_analyses(id);


--
-- Name: analysis_taggings fk_rails_cc8b68bfb4; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_taggings
    ADD CONSTRAINT fk_rails_cc8b68bfb4 FOREIGN KEY (tag_id) REFERENCES public.analysis_tags(id);


--
-- Name: analytics_dimension_locales_fact_visits fk_rails_cd2a592e7b; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analytics_dimension_locales_fact_visits
    ADD CONSTRAINT fk_rails_cd2a592e7b FOREIGN KEY (fact_visit_id) REFERENCES public.analytics_fact_visits(id);


--
-- Name: ai_assistant_tool_calls fk_rails_ce20ecefd4; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ai_assistant_tool_calls
    ADD CONSTRAINT fk_rails_ce20ecefd4 FOREIGN KEY (decided_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: jobs_trackers fk_rails_cfd1ddfa6b; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.jobs_trackers
    ADD CONSTRAINT fk_rails_cfd1ddfa6b FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: email_bans fk_rails_d15949a47c; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_bans
    ADD CONSTRAINT fk_rails_d15949a47c FOREIGN KEY (banned_by_id) REFERENCES public.users(id);


--
-- Name: webhooks_subscriptions fk_rails_d182afe5ca; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.webhooks_subscriptions
    ADD CONSTRAINT fk_rails_d182afe5ca FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE;


--
-- Name: projects fk_rails_d1892257e3; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.projects
    ADD CONSTRAINT fk_rails_d1892257e3 FOREIGN KEY (default_assignee_id) REFERENCES public.users(id);


--
-- Name: static_pages_spaces fk_rails_d41f96bbfb; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.static_pages_spaces
    ADD CONSTRAINT fk_rails_d41f96bbfb FOREIGN KEY (space_id) REFERENCES public.spaces(id);


--
-- Name: idea_answer_edits fk_rails_d5c9e53973; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.idea_answer_edits
    ADD CONSTRAINT fk_rails_d5c9e53973 FOREIGN KEY (idea_id) REFERENCES public.ideas(id) ON DELETE CASCADE;


--
-- Name: groups_projects fk_rails_d6353758d5; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.groups_projects
    ADD CONSTRAINT fk_rails_d6353758d5 FOREIGN KEY (group_id) REFERENCES public.groups(id);


--
-- Name: ideas_input_topics fk_rails_d68de6da88; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ideas_input_topics
    ADD CONSTRAINT fk_rails_d68de6da88 FOREIGN KEY (input_topic_id) REFERENCES public.input_topics(id);


--
-- Name: analysis_moved_taggings fk_rails_da824572eb; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_moved_taggings
    ADD CONSTRAINT fk_rails_da824572eb FOREIGN KEY (tag_id) REFERENCES public.analysis_tags(id) ON DELETE SET NULL;


--
-- Name: projects_global_topics fk_rails_db7813bfef; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.projects_global_topics
    ADD CONSTRAINT fk_rails_db7813bfef FOREIGN KEY (global_topic_id) REFERENCES public.global_topics(id);


--
-- Name: analysis_summaries fk_rails_dbd13460f0; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_summaries
    ADD CONSTRAINT fk_rails_dbd13460f0 FOREIGN KEY (background_task_id) REFERENCES public.analysis_background_tasks(id);


--
-- Name: project_folders_images fk_rails_dcbc962cfe; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_folders_images
    ADD CONSTRAINT fk_rails_dcbc962cfe FOREIGN KEY (project_folder_id) REFERENCES public.project_folders_folders(id);


--
-- Name: impact_tracking_pageviews fk_rails_dd3b2cc184; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.impact_tracking_pageviews
    ADD CONSTRAINT fk_rails_dd3b2cc184 FOREIGN KEY (session_id) REFERENCES public.impact_tracking_sessions(id);


--
-- Name: official_feedbacks fk_rails_ddd7e21dfa; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.official_feedbacks
    ADD CONSTRAINT fk_rails_ddd7e21dfa FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: idea_answer_edits fk_rails_dde51bd223; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.idea_answer_edits
    ADD CONSTRAINT fk_rails_dde51bd223 FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: project_reviews fk_rails_de7c38cbc4; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_reviews
    ADD CONSTRAINT fk_rails_de7c38cbc4 FOREIGN KEY (reviewer_id) REFERENCES public.users(id);


--
-- Name: form_logic_rules fk_rails_dea9719106; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.form_logic_rules
    ADD CONSTRAINT fk_rails_dea9719106 FOREIGN KEY (target_page_id) REFERENCES public.custom_fields(id) ON DELETE RESTRICT;


--
-- Name: files_projects fk_rails_df4dbb0098; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.files_projects
    ADD CONSTRAINT fk_rails_df4dbb0098 FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: baskets_ideas fk_rails_dfb57cbce2; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.baskets_ideas
    ADD CONSTRAINT fk_rails_dfb57cbce2 FOREIGN KEY (basket_id) REFERENCES public.baskets(id);


--
-- Name: form_logic_rules fk_rails_e1bb306f8a; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.form_logic_rules
    ADD CONSTRAINT fk_rails_e1bb306f8a FOREIGN KEY (form_id) REFERENCES public.custom_forms(id) ON DELETE CASCADE;


--
-- Name: permissions_custom_fields fk_rails_e211dc8f99; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.permissions_custom_fields
    ADD CONSTRAINT fk_rails_e211dc8f99 FOREIGN KEY (permission_id) REFERENCES public.permissions(id);


--
-- Name: project_imports fk_rails_e32dbeb2df; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_imports
    ADD CONSTRAINT fk_rails_e32dbeb2df FOREIGN KEY (import_user_id) REFERENCES public.users(id);


--
-- Name: analysis_comments_summaries fk_rails_e51f754cf7; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_comments_summaries
    ADD CONSTRAINT fk_rails_e51f754cf7 FOREIGN KEY (idea_id) REFERENCES public.ideas(id);


--
-- Name: custom_field_bins fk_rails_e6f48b841d; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.custom_field_bins
    ADD CONSTRAINT fk_rails_e6f48b841d FOREIGN KEY (custom_field_option_id) REFERENCES public.custom_field_options(id);


--
-- Name: nav_bar_items fk_rails_e8076fb9f6; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nav_bar_items
    ADD CONSTRAINT fk_rails_e8076fb9f6 FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: polls_response_options fk_rails_e871bf6e26; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.polls_response_options
    ADD CONSTRAINT fk_rails_e871bf6e26 FOREIGN KEY (response_id) REFERENCES public.polls_responses(id);


--
-- Name: static_pages_global_topics fk_rails_edc8786515; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.static_pages_global_topics
    ADD CONSTRAINT fk_rails_edc8786515 FOREIGN KEY (global_topic_id) REFERENCES public.global_topics(id);


--
-- Name: oauth_access_tokens fk_rails_ee63f25419; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.oauth_access_tokens
    ADD CONSTRAINT fk_rails_ee63f25419 FOREIGN KEY (resource_owner_id) REFERENCES public.users(id);


--
-- Name: project_imports fk_rails_efff220342; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_imports
    ADD CONSTRAINT fk_rails_efff220342 FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: file_attachments fk_rails_f06e641e03; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.file_attachments
    ADD CONSTRAINT fk_rails_f06e641e03 FOREIGN KEY (file_id) REFERENCES public.files(id);


--
-- Name: custom_field_bins fk_rails_f09b1bc4cd; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.custom_field_bins
    ADD CONSTRAINT fk_rails_f09b1bc4cd FOREIGN KEY (custom_field_id) REFERENCES public.custom_fields(id);


--
-- Name: notifications fk_rails_f1d8986d29; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT fk_rails_f1d8986d29 FOREIGN KEY (idea_status_id) REFERENCES public.idea_statuses(id);


--
-- Name: report_builder_published_graph_data_units fk_rails_f21a19c203; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.report_builder_published_graph_data_units
    ADD CONSTRAINT fk_rails_f21a19c203 FOREIGN KEY (report_id) REFERENCES public.report_builder_reports(id);


--
-- Name: cosponsorships fk_rails_f32533b783; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cosponsorships
    ADD CONSTRAINT fk_rails_f32533b783 FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: comments fk_rails_f44b1e3c8a; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.comments
    ADD CONSTRAINT fk_rails_f44b1e3c8a FOREIGN KEY (author_id) REFERENCES public.users(id);


--
-- Name: files_projects fk_rails_f5c8c46abb; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.files_projects
    ADD CONSTRAINT fk_rails_f5c8c46abb FOREIGN KEY (file_id) REFERENCES public.files(id);


--
-- Name: confirmations fk_rails_f8bd36e66a; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.confirmations
    ADD CONSTRAINT fk_rails_f8bd36e66a FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: events_attendances fk_rails_fba307ba3b; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events_attendances
    ADD CONSTRAINT fk_rails_fba307ba3b FOREIGN KEY (event_id) REFERENCES public.events(id);


--
-- Name: idea_exposures fk_rails_fd29df3731; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.idea_exposures
    ADD CONSTRAINT fk_rails_fd29df3731 FOREIGN KEY (idea_id) REFERENCES public.ideas(id);


--
-- Name: project_reviews fk_rails_fdbeb12ddd; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_reviews
    ADD CONSTRAINT fk_rails_fdbeb12ddd FOREIGN KEY (requester_id) REFERENCES public.users(id);


--
-- Name: analysis_questions fk_rails_ff62676629; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_questions
    ADD CONSTRAINT fk_rails_ff62676629 FOREIGN KEY (chat_id) REFERENCES public.analysis_chats(id) ON DELETE SET NULL;


--
-- PostgreSQL database dump complete
--

SET search_path TO public,shared_extensions;

INSERT INTO "schema_migrations" (version) VALUES
('20261209140000'),
('20261209130000'),
('20261209120100'),
('20261209100300'),
('20261209100100'),
('20261208150100'),
('20261208130100'),
('20261208120100'),
('20261208100100'),
('20261208090100'),
('20261207180100'),
('20261203160101'),
('20261203160000'),
('20261203150100'),
('20261203141100'),
('20261203141000'),
('20261203140000'),
('20261203130000'),
('20261203120100'),
('20261203120000'),
('20261203090000'),
('20261202220000'),
('20261202200100'),
('20261202180000'),
('20261202160000'),
('20261202140000'),
('20261202115900'),
('20261202100000'),
('20261130092521'),
('20261126150000'),
('20261124133741'),
('20261113090000'),
('20261106130200'),
('20261106130100'),
('20261104124910'),
('20261104124909'),
('20261104100050'),
('20261104100000'),
('20261028180200'),
('20261028180100'),
('20261028170100'),
('20261028160100'),
('20261028150100'),
('20261028141100'),
('20261028140100'),
('20261028130100'),
('20261028120100'),
('20261027120100'),
('20261027120000'),
('20261019100000'),
('20261014200000'),
('20261014130100'),
('20261014120100'),
('20261014110100'),
('20261014100100'),
('20261014100000'),
('20261013120000'),
('20261012130100'),
('20261012120000'),
('20261012100100'),
('20261009200000'),
('20261009150100'),
('20261009140100'),
('20261009130100'),
('20261009120100'),
('20261009110100'),
('20261009100100'),
('20261008120000'),
('20261006190100'),
('20261006180100'),
('20261006170100'),
('20261006160100'),
('20261006140100'),
('20261006120100'),
('20261006090100'),
('20261005100000'),
('20261001090000'),
('20260930100000'),
('20260930090000'),
('20260928120000'),
('20260922150448'),
('20260915134812'),
('20260915120000'),
('20260915103146'),
('20260915081521'),
('20260910103205'),
('20260910082118'),
('20260909100000'),
('20260908144646'),
('20260904074654'),
('20260827120000'),
('20260824210219'),
('20260824210218'),
('20260821210000'),
('20260821090000'),
('20260821000000'),
('20260820000000'),
('20260811145845'),
('20260811105004'),
('20260810100000'),
('20260805000000'),
('20260727100000'),
('20260727000000'),
('20260713000000'),
('20260707190000'),
('20260707185000'),
('20260707171133'),
('20260707170049'),
('20260707164511'),
('20260707161925'),
('20260701113056'),
('20260630140754'),
('20260625093937'),
('20260623120000'),
('20260622120000'),
('20260618120100'),
('20260618120000'),
('20260617131000'),
('20260617120000'),
('20260617090200'),
('20260617090100'),
('20260617090000'),
('20260611120000'),
('20260611000000'),
('20260605120000'),
('20260602120000'),
('20260528180000'),
('20260528120000'),
('20260522000000'),
('20260521120000'),
('20260519150520'),
('20260519142440'),
('20260519093224'),
('20260518120000'),
('20260429101252'),
('20260421105121'),
('20260420120659'),
('20260408161034'),
('20260408131955'),
('20260323120000'),
('20260313160000'),
('20260313120000'),
('20260312142054'),
('20260311100002'),
('20260311100001'),
('20260311100000'),
('20260309120000'),
('20260303191050'),
('20260302101045'),
('20260302100745'),
('20260302100636'),
('20260227120000'),
('20260223103753'),
('20260205124240'),
('20260127094257'),
('20260127092840'),
('20260127090030'),
('20260126154950'),
('20260126104246'),
('20260122100950'),
('20260121111117'),
('20260120123325'),
('20260115115438'),
('20260107121024'),
('20260107115454'),
('20251224101437'),
('20251222000002'),
('20251222000001'),
('20251217110845'),
('20251212135514'),
('20251209135529'),
('20251208163107'),
('20251208000001'),
('20251203114945'),
('20251201130137'),
('20251127085639'),
('20251124000000'),
('20251120113747'),
('20251029135211'),
('20251022100725'),
('20251022100724'),
('20251022100723'),
('20251021150138'),
('20251017141405'),
('20251001090229'),
('20251001090208'),
('20251001083036'),
('20250930942638'),
('20250922131002'),
('20250915151900'),
('20250910093500'),
('20250829154300'),
('20250808071349'),
('20250807120354'),
('20250807000000'),
('20250730150828'),
('20250730103628'),
('20250729181738'),
('20250725204303'),
('20250724190507'),
('20250724074646'),
('20250716141100'),
('20250716102450'),
('20250715075008'),
('20250714165020'),
('20250714155020'),
('20250714073201'),
('20250708085259'),
('20250703120000'),
('20250702085136'),
('20250627113458'),
('20250626072615'),
('20250624134747'),
('20250624102147'),
('20250623094500'),
('20250618151933'),
('20250616142444'),
('20250611110008'),
('20250610112901'),
('20250609151800'),
('20250605090517'),
('20250603161856'),
('20250528153448'),
('20250527084054'),
('20250521085055'),
('20250519080057'),
('20250513160156'),
('20250509140651'),
('20250509131056'),
('20250502112945'),
('20250501134516'),
('20250416120221'),
('20250415132943'),
('20250415094344'),
('20250409111817'),
('20250327095857'),
('20250320010716'),
('20250319145637'),
('20250317825496'),
('20250317143543'),
('20250311141109'),
('20250307924725'),
('20250305202848'),
('20250305111507'),
('20250224150953'),
('20250220161323'),
('20250219104523'),
('20250218094339'),
('20250217295025'),
('20250210181753'),
('20250204143605'),
('20250120125531'),
('20250117121004'),
('20250101000000'),
('20241230172612'),
('20241230165518'),
('20241230165323'),
('20241227103433'),
('20241226093506'),
('20241224115952'),
('20241204144321'),
('20241204133717'),
('20241203151945'),
('20241127093339'),
('20241127074734'),
('20241125094100'),
('20241125094000'),
('20241115141717'),
('20241115141553'),
('20241112110758'),
('20241105081014'),
('20241105053934'),
('20241105053818'),
('20241029080612'),
('20241028162618'),
('20241024110349'),
('20241022101049'),
('20241016201503'),
('20241011816395'),
('20241011101454'),
('20241008143004'),
('20241002200522'),
('20241001101704'),
('20240926175000'),
('20240923112801'),
('20240923112800'),
('20240917181018'),
('20240911143007'),
('20240829185625'),
('20240826083227'),
('20240821135150'),
('20240814163522'),
('20240814133336'),
('20240812115140'),
('20240806161121'),
('20240805121645'),
('20240731223530'),
('20240731181623'),
('20240730093933'),
('20240729141927'),
('20240722090955'),
('20240710101033'),
('202407081751'),
('20240612134240'),
('20240606112752'),
('20240516113700'),
('20240510103700'),
('20240508133950'),
('20240508124400'),
('20240504212048'),
('20240419100508'),
('20240418081854'),
('20240417150820'),
('20240417064819'),
('20240409150000'),
('20240328141200'),
('20240305122502'),
('20240301120023'),
('20240229195843'),
('20240228145938'),
('20240227092300'),
('20240226170510'),
('20240221145522'),
('20240219104431'),
('20240219104430'),
('20240214125557'),
('20240212133704'),
('20240206165004'),
('20240201141520'),
('20240130170644'),
('20240130142750'),
('20240126122702'),
('20240124173411'),
('20240123102956'),
('20240115142433'),
('20240112103545'),
('20231214100537'),
('20231212151032'),
('20231130093345'),
('20231124114112'),
('20231124112723'),
('20231124090234'),
('20231123173159'),
('20231123161330'),
('20231123141534'),
('20231120090516'),
('20231110112415'),
('20231109101517'),
('20231103094549'),
('20231031175023'),
('20231024082513'),
('20231018083110'),
('20231003095622'),
('20230927135924'),
('20230915391649'),
('20230913121819'),
('20230911121820'),
('20230906104541'),
('20230825121819'),
('20230825121818'),
('20230823204209'),
('20230817134213'),
('20230817133411'),
('20230816104548'),
('20230815182301'),
('20230815119289'),
('20230815085922'),
('20230814115846'),
('20230811123114'),
('20230804142723'),
('20230803112021'),
('20230801141534'),
('20230801135355'),
('20230801095755'),
('20230728160743'),
('20230728130913'),
('20230727145653'),
('20230727090914'),
('20230726160134'),
('20230726150159'),
('20230725142113'),
('20230725121109'),
('20230719221540'),
('20230719221539'),
('20230718214736'),
('20230718124121'),
('20230718121501'),
('20230710143815'),
('20230705172856'),
('20230703175732'),
('20230703112343'),
('20230629120434'),
('20230629095724'),
('20230623085057'),
('20230622132238'),
('20230621144312'),
('20230621091448'),
('20230620114801'),
('20230616134441'),
('20230609161522'),
('20230608120425'),
('20230608120051'),
('20230607162320'),
('20230607142901'),
('20230606132255'),
('20230605133845'),
('20230601085753'),
('20230524151508'),
('20230524085443'),
('20230519085843'),
('20230518133943'),
('20230518094411'),
('20230517145937'),
('20230517064632'),
('20230516150847'),
('20230516135820'),
('20230405162820'),
('20230403145652'),
('20230321153659'),
('20230314110825'),
('20230307101320'),
('20230213120148'),
('20230208142802'),
('20230206090743'),
('20230131143907'),
('20230131122140'),
('20230131091656'),
('20230127201927'),
('20221205112729'),
('20221205095831'),
('20221202110054'),
('20221118094022'),
('20221115113353'),
('20221114094435'),
('20221111132019'),
('20221110105544'),
('20221107124858'),
('20221103153024'),
('20221028082913'),
('20221027170719'),
('20221027125738'),
('20221025131832'),
('20221025100507'),
('20221021140619'),
('20221018135644'),
('20221011092349'),
('20221006100512'),
('20221006095042'),
('20221006071220'),
('20221001123808'),
('20220929125457'),
('20220929125456'),
('20220927114325'),
('20220927091942'),
('20220906074349'),
('20220831171634'),
('20220831142106'),
('20220831102114'),
('20220830144847'),
('20220826025846'),
('20220826025845'),
('20220826025844'),
('20220826025843'),
('20220826025842'),
('20220826025841'),
('20220826025840'),
('20220822140950'),
('20220822140949'),
('20220818165037'),
('20220810084347'),
('20220808074431'),
('20220719103052'),
('20220713141438'),
('20220707102050'),
('20220630084221'),
('20220620101315'),
('20220615095516'),
('20220614135644'),
('20220610072149'),
('20220531123916'),
('20220523110954'),
('20220415074726'),
('20220407131522'),
('20220324073642'),
('20220308184000'),
('20220302143958'),
('20220214110500'),
('20220211143841'),
('20220207103216'),
('20220126110341'),
('20220120154239'),
('20220114095033'),
('20220112081701'),
('20212006161358'),
('20212006161357'),
('20211906161362'),
('20211906161361'),
('20211906161360'),
('20211906161359'),
('20211806161357'),
('20211806161356'),
('20211806161355'),
('20211806161354'),
('20210902121357'),
('20210902121356'),
('20210902121355'),
('20210722110109'),
('20210624163536'),
('20210619133856'),
('20210601061247'),
('20210521101107'),
('20210518143118'),
('20210512094502'),
('20210506151054'),
('20210430154637'),
('20210413172107'),
('20210402103419'),
('20210324181814'),
('20210324181315'),
('20210324164740'),
('20210324164613'),
('20210319161957'),
('20210319100008'),
('20210317114361'),
('20210317114360'),
('20210316113654'),
('20210312123927'),
('20210304203413'),
('20210217112905'),
('20210211144443'),
('20210127112937'),
('20210127112825'),
('20210127112755'),
('20210127105555'),
('20210119144531'),
('20210112155555'),
('20201217170635'),
('20201204134337'),
('20201130161115'),
('20201127160903'),
('20201120190900'),
('20201120173700'),
('20201116092907'),
('20201116092906'),
('20201102093045'),
('20201029180155'),
('20201022160000'),
('20201018122834'),
('20201015180356'),
('20201014180247'),
('20201007102916'),
('20201001174500'),
('20200911150057'),
('20200902151045'),
('20200820141351'),
('20200807132541'),
('20200805132331'),
('20200527094026'),
('20200527093956'),
('20200519164633'),
('20200423123927'),
('20200325160114'),
('20200319101312'),
('20200318220615'),
('20200318220614'),
('20200316155355'),
('20200316142822'),
('20200316142821'),
('20200316142820'),
('20200311132551'),
('20200310101259'),
('20200306160918'),
('20200226124456'),
('20200213001613'),
('20200206165218'),
('20200206162013'),
('20200206081103'),
('20200131133006'),
('20200131130350'),
('20200131124534'),
('20200109163736'),
('20191218161144'),
('20191213130342'),
('20191213112024'),
('20191211104007'),
('20191210205216'),
('20191209183623'),
('20191209135917'),
('20191114092523'),
('20191023121111'),
('20191014135916'),
('20191008115234'),
('20190909124938'),
('20190909124937'),
('20190906093107'),
('20190905123110'),
('20190905123108'),
('20190904135344'),
('20190904135343'),
('20190816143358'),
('20190730131947'),
('20190724095644'),
('20190701091036'),
('20190607132326'),
('20190605125206'),
('20190604135000'),
('20190603142853'),
('20190603141415'),
('20190603135926'),
('20190603100803'),
('20190603100709'),
('20190531143638'),
('20190528101954'),
('20190527091133'),
('20190325155516'),
('20190325142711'),
('20190318145229'),
('20190313091027'),
('20190312154517'),
('20190220152327'),
('20190215155920'),
('20190211134223'),
('20190211103921'),
('20190129100321'),
('20190124094814'),
('20190107123605'),
('20181210113428'),
('20181205134744'),
('20181022092934'),
('20181011143305'),
('20180920155127'),
('20180920155012'),
('20180919144612'),
('20180913155502'),
('20180913085920'),
('20180913085107'),
('20180912135727'),
('20180829162620'),
('20180824094903'),
('20180815114124'),
('20180815114123'),
('20180815114122'),
('20180815114121'),
('20180813093429'),
('20180809134021'),
('20180809133236'),
('20180801130039'),
('20180705085133'),
('20180610165230'),
('20180516143348'),
('20180424190024'),
('20180424190023'),
('20180423123634'),
('20180423123610'),
('20180423123552'),
('20180423120217'),
('20180412140227'),
('20180405195146'),
('20180405090646'),
('20180404092302'),
('20180328123240'),
('20180327132833'),
('20180327085216'),
('20180309160219'),
('20180307132304'),
('20180302145039'),
('20180302100342'),
('20180221143137'),
('20180220144702'),
('20180220142344'),
('20180215130118'),
('20180215090033'),
('20180209161249'),
('20180206132516'),
('20180118125241'),
('20180117105551'),
('20180117103530'),
('20180108153406'),
('20180108144119'),
('20180108144026'),
('20180108134711'),
('20180103163513'),
('20171221145649'),
('20171218134052'),
('20171209082850'),
('20171204155602'),
('20171127103900'),
('20171117155422'),
('20171117114456'),
('20171115092024'),
('20171113100102'),
('20171106212610'),
('20171101102506'),
('20171031131310'),
('20171029143741'),
('20171023192224'),
('20171022182428'),
('20171020101837'),
('20171010114644'),
('20171010114629'),
('20171010091219'),
('20170918101800'),
('20170719172958'),
('20170719160834'),
('20170718121258'),
('20170718095819'),
('20170705093317'),
('20170705093051'),
('20170704729304'),
('20170703234313'),
('20170620083943'),
('20170620074738'),
('20170607123146'),
('20170602105428'),
('20170531144653'),
('20170525125712'),
('20170520134018'),
('20170520132308'),
('20170509093623'),
('20170503161621'),
('20170424201042'),
('20170418104454'),
('20170415160722'),
('20170410152320'),
('20170407113052'),
('20170330122943'),
('20170319000059'),
('20170318181018'),
('20170318155729'),
('20170318144700'),
('20170318143940'),
('20170318141825'),
('20170317151309'),
('20170317133413'),
('20170314053812'),
('20170302155043'),
('20170301182502');

