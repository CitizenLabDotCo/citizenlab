# frozen_string_literal: true

class ProjectCopyService
  # The models and attributes that make up a project template, in the order the export
  # writes them, with how the export gets the value of each attribute:
  # - `:column`: the value of the record's attribute of the same name.
  # - `:timestamp`: the same, shifted along with the other dates of the project.
  # - `:unshifted_timestamp`: the same, as it is.
  # - `:upload`: the address of the file in the record's uploader. The attribute is
  #   `remote_<uploader>_url`.
  # - `{ ref: name }`: the exported record that the `<attribute>_id` column points to.
  #   `name` is the name the export stores those records under. With `optional: true`
  #   the attribute is left out of a record whose column is empty. With `required: true`
  #   the record belongs to the one it points to, and an import refuses it without one.
  # - `{ group: name }`: a column that only records of that group have in the template.
  #   The export decides which groups a record is in.
  # - `:custom`: the export supplies the value.
  # - `:optional`: the export supplies the value, or leaves the attribute out.
  # - `{ records: attributes }`: a list of the records of the association the attribute is
  #   named after, each with these attributes.
  # - `{ record: attributes }`: one nested record with these attributes. The export
  #   supplies it.
  module Schema # rubocop:disable Metrics/ModuleLength
    # Records that a template only holds inside another record. They are kept out of
    # ATTRIBUTES, because every model in ATTRIBUTES can be imported as a record of its own.
    TEXT_IMAGE = {
      'imageable_field' => :column,
      'remote_image_url' => :upload,
      'text_reference' => :column,
      'created_at' => :unshifted_timestamp,
      'updated_at' => :unshifted_timestamp
    }.freeze

    ADMIN_PUBLICATION = {
      'publication_status' => :custom
    }.freeze

    # The models a template holds records of, by their name in the template, each with
    # the attributes of its records.
    ATTRIBUTES = {
      'project' => {
        'title_multiloc' => :custom,
        'created_at' => :timestamp,
        'updated_at' => :timestamp,
        'remote_header_bg_url' => :upload,
        'visible_to' => :column,
        'description_preview_multiloc' => :column,
        'admin_publication_attributes' => { record: ADMIN_PUBLICATION },
        'text_images_attributes' => { records: TEXT_IMAGE },
        'include_all_areas' => :column,
        'hidden' => :column,
        'live_auto_input_topics_enabled' => :column,
        'header_bg_alt_text_multiloc' => :column,
        'internal_role' => :column,
        'listed' => :column,
        'track_participation_location' => :column,
        'track_participation_device' => :column,
        'space_id' => :custom,
        'slug' => :optional
      },
      'project_image' => {
        'project_ref' => { ref: :project, required: true },
        'remote_image_url' => :custom,
        'alt_text_multiloc' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'phase' => {
        'project_ref' => { ref: :project, required: true },
        'title_multiloc' => :column,
        'description_multiloc' => :column,
        'start_at' => :custom,
        'end_at' => :custom,
        'created_at' => :timestamp,
        'updated_at' => :timestamp,
        'text_images_attributes' => { records: TEXT_IMAGE },
        'presentation_mode' => :column,
        'available_views' => :column,
        'participation_method' => :column,
        'submission_enabled' => :column,
        'commenting_enabled' => :column,
        'reacting_enabled' => :column,
        'reacting_like_method' => :column,
        'reacting_like_limited_max' => :column,
        'reacting_dislike_enabled' => :column,
        'reacting_dislike_method' => :column,
        'reacting_dislike_limited_max' => :column,
        'poll_anonymous' => :column,
        'ideas_order' => :column,
        'input_term' => :column,
        'baskets_count' => :custom,
        'votes_count' => :custom,
        'prescreening_mode' => :column,
        'expire_days_limit' => :column,
        'reacting_threshold' => :column,
        'allow_anonymous_participation' => :column,
        'draft_description_multiloc' => :column,
        'manual_voters_amount' => :column,
        'manual_voters_last_updated_at' => :timestamp,
        'manual_voters_last_updated_by_ref' => { ref: :user },
        'similarity_enabled' => :column,
        'similarity_threshold_body' => :column,
        'similarity_threshold_title' => :column,
        'voting_filtering_enabled' => :column,
        'voting_term_plural_multiloc' => :column,
        'voting_term_singular_multiloc' => :column,
        'placement_type' => :column,
        'voting_method' => { group: :voting },
        'voting_max_total' => { group: :voting },
        'voting_min_total' => { group: :voting },
        'voting_max_votes_per_idea' => { group: :voting },
        'voting_min_selected_options' => { group: :voting },
        'vote_term' => { group: :voting },
        'autoshare_results_enabled' => { group: :voting },
        'survey_embed_url' => { group: :survey },
        'survey_service' => { group: :survey },
        'survey_popup_frequency' => { group: :survey },
        'document_annotation_embed_url' => { group: :document_annotation },
        'native_survey_title_multiloc' => { group: :survey_form },
        'native_survey_button_multiloc' => { group: :survey_form },
        'allow_multiple_responses' => { group: :survey_form }
      },
      'custom_form' => {
        'participation_context_ref' => { ref: %i[project phase], required: true },
        'print_start_multiloc' => :column,
        'print_end_multiloc' => :column,
        'print_personal_data_fields' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'custom_field' => {
        'resource_ref' => { ref: :custom_form },
        'resource_type' => :column,
        'key' => :column,
        'input_type' => :column,
        'title_multiloc' => :column,
        'description_multiloc' => :column,
        'ordering' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp,
        'enabled' => :column,
        'required' => :column,
        'code' => :column,
        'hidden' => :column,
        'maximum' => :column,
        'min_characters' => :column,
        'max_characters' => :column,
        'ask_follow_up' => :column,
        'question_category' => :column,
        'include_in_printed_form' => :column,
        'answers_visible_to' => :column,
        'show_as_filter' => :column,
        'linear_scale_label_1_multiloc' => :column,
        'linear_scale_label_2_multiloc' => :column,
        'linear_scale_label_3_multiloc' => :column,
        'linear_scale_label_4_multiloc' => :column,
        'linear_scale_label_5_multiloc' => :column,
        'linear_scale_label_6_multiloc' => :column,
        'linear_scale_label_7_multiloc' => :column,
        'linear_scale_label_8_multiloc' => :column,
        'linear_scale_label_9_multiloc' => :column,
        'linear_scale_label_10_multiloc' => :column,
        'linear_scale_label_11_multiloc' => :column,
        'select_count_enabled' => :column,
        'maximum_select_count' => :column,
        'minimum_select_count' => :column,
        'random_option_ordering' => :column,
        'dropdown_layout' => :column,
        'page_layout' => :column,
        'page_button_link' => :column,
        'page_button_label_multiloc' => :column,
        'text_images_attributes' => { records: TEXT_IMAGE }
      },
      'custom_field_option' => {
        'custom_field_ref' => { ref: :custom_field, required: true },
        'key' => :column,
        'title_multiloc' => :column,
        'ordering' => :column,
        'other' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'custom_field_option_image' => {
        'custom_field_option_ref' => { ref: :custom_field_option, required: true },
        'remote_image_url' => :upload,
        'ordering' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'custom_field_matrix_statement' => {
        'custom_field_ref' => { ref: :custom_field, required: true },
        'title_multiloc' => :column,
        'key' => :column,
        'ordering' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'form_logic_jump' => {
        'form_ref' => { ref: :custom_form, required: true },
        'page_ref' => { ref: :custom_field },
        'position' => :column,
        'match' => :column,
        'target_page_ref' => { ref: :custom_field },
        'target_end' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'form_logic_next_page' => {
        'form_ref' => { ref: :custom_form, required: true },
        'page_ref' => { ref: :custom_field },
        'target_page_ref' => { ref: :custom_field },
        'target_end' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'form_logic_field_rule' => {
        'form_ref' => { ref: :custom_form, required: true },
        'field_ref' => { ref: :custom_field },
        'action' => :column,
        'match' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'form_logic_condition' => {
        'jump_ref' => { ref: :form_logic_jump },
        'field_rule_ref' => { ref: :form_logic_field_rule },
        'position' => :column,
        'operator' => :column,
        'source_field_ref' => { ref: :custom_field },
        'source_statement_ref' => { ref: :custom_field_matrix_statement },
        'value' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'form_logic_condition_option' => {
        'condition_ref' => { ref: :form_logic_condition, required: true },
        'option_ref' => { ref: :custom_field_option },
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'permission' => {
        'action' => :column,
        'permitted_by' => :column,
        'permission_scope_ref' => { ref: :phase, required: true },
        'custom_fields_behavior' => :column,
        'access_denied_explanation_multiloc' => :column,
        'everyone_tracking_enabled' => :column,
        'verification_expiry' => :column,
        'require_confirmed_email' => :column,
        'confirmed_email_expiry' => :column,
        'require_name' => :column,
        'require_password' => :column,
        'require_verification' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp,
        'user_fields_in_form' => :column,
        'user_data_collection' => :column,
        'require_confirmed_phone_number' => :column,
        'confirmed_phone_number_expiry' => :column
      },
      'polls/question' => {
        'phase_ref' => { ref: :phase, required: true },
        'title_multiloc' => :column,
        'ordering' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp,
        'question_type' => :column,
        'max_options' => :column
      },
      'polls/option' => {
        'question_ref' => { ref: :poll_question, required: true },
        'title_multiloc' => :column,
        'ordering' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'volunteering/cause' => {
        'phase_ref' => { ref: :phase, required: true },
        'title_multiloc' => :column,
        'description_multiloc' => :column,
        'remote_image_url' => :upload,
        'ordering' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'custom_maps/map_config' => {
        'mappable_ref' => { ref: %i[project custom_field], required: true },
        'center_geojson' => :column,
        'zoom_level' => :custom,
        'tile_provider' => :column,
        'esri_web_map_id' => :column,
        'esri_base_map_id' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'custom_maps/layer' => {
        'map_config_ref' => { ref: :maps_map_config, required: true },
        'type' => :column,
        'layer_url' => :column,
        'title_multiloc' => :column,
        'geojson' => :column,
        'default_enabled' => :column,
        'marker_svg_url' => :column,
        'ordering' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'input_topic' => {
        'project_ref' => { ref: :project, required: true },
        'parent_ref' => { ref: :input_topic },
        'title_multiloc' => :column,
        'description_multiloc' => :column,
        'icon' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'content_builder/layout' => {
        'content_buildable_ref' => { ref: :project, required: true },
        'content_buildable_type' => :column,
        'code' => :column,
        'enabled' => :column,
        'craftjs_json' => :custom,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'content_builder/layout_image' => {
        'code' => :custom,
        'remote_image_url' => :upload,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'event' => {
        'project_ref' => { ref: :project, required: true },
        'title_multiloc' => :column,
        'description_multiloc' => :column,
        'location_multiloc' => :column,
        'location_point_geojson' => :column,
        'online_link' => :column,
        'start_at' => :timestamp,
        'end_at' => :timestamp,
        'address_1' => :column,
        'address_2_multiloc' => :column,
        'using_url' => :column,
        'attend_button_multiloc' => :column,
        'maximum_attendees' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp,
        'text_images_attributes' => { records: TEXT_IMAGE }
      },
      'event_image' => {
        'event_ref' => { ref: :event, required: true },
        'remote_image_url' => :upload,
        'alt_text_multiloc' => :column,
        'ordering' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'user' => {
        'email' => :column,
        'password_digest' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp,
        'remote_avatar_url' => :upload,
        'first_name' => :column,
        'last_name' => :column,
        'locale' => :column,
        'bio_multiloc' => :column,
        'registration_completed_at' => :timestamp,
        'verified' => :column,
        'block_start_at' => :custom,
        'block_end_at' => :custom,
        'block_reason' => :column,
        'unique_code' => :column,
        'password' => :optional
      },
      'idea' => {
        'title_multiloc' => :column,
        'body_multiloc' => :column,
        'publication_status' => :column,
        'submitted_at' => :timestamp,
        'published_at' => :timestamp,
        'project_ref' => { ref: :project, required: true },
        'author_ref' => { ref: :user },
        'author_hash' => :column,
        'anonymous' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp,
        'location_point_geojson' => :column,
        'location_description' => :column,
        'budget' => :column,
        'proposed_budget' => :column,
        'baskets_count' => :column,
        'votes_count' => :column,
        'manual_votes_amount' => :column,
        'manual_votes_last_updated_at' => :timestamp,
        'manual_votes_last_updated_by_ref' => { ref: :user },
        'text_images_attributes' => { records: TEXT_IMAGE },
        'creation_phase_ref' => { ref: :phase }
      },
      'basket' => {
        'submitted_at' => :timestamp,
        'user_ref' => { ref: :user },
        'phase_ref' => { ref: :phase, required: true },
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'baskets_idea' => {
        'basket_ref' => { ref: :basket, required: true },
        'idea_ref' => { ref: :idea, required: true },
        'votes' => :column
      },
      'idea_image' => {
        'idea_ref' => { ref: :idea, required: true },
        'remote_image_url' => :upload,
        'ordering' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'ideas_phase' => {
        'idea_ref' => { ref: :idea, required: true },
        'phase_ref' => { ref: :phase, required: true },
        'baskets_count' => :column,
        'votes_count' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'comment' => {
        'author_ref' => { ref: :user },
        'author_hash' => :column,
        'anonymous' => :column,
        'idea_ref' => { ref: :idea, required: true },
        'body_multiloc' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp,
        'publication_status' => :column,
        'body_updated_at' => :timestamp,
        'parent_ref' => { ref: :comment, optional: true }
      },
      'official_feedback' => {
        'idea_ref' => { ref: :idea, required: true },
        'user_ref' => { ref: :user },
        'body_multiloc' => :column,
        'author_multiloc' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'cosponsorship' => {
        'idea_ref' => { ref: :idea, required: true },
        'user_ref' => { ref: :user },
        'status' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'reaction' => {
        'reactable_ref' => { ref: %i[idea comment], required: true },
        'user_ref' => { ref: :user },
        'mode' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'follower' => {
        'followable_ref' => { ref: %i[project idea], required: true },
        'user_ref' => { ref: :user },
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'custom_field_answer' => {
        'answerable_ref' => { ref: %i[idea user], required: true },
        'custom_field_ref' => { ref: :custom_field, required: true },
        'key' => :column,
        'value' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'volunteering/volunteer' => {
        'cause_ref' => { ref: :volunteering_cause, required: true },
        'user_ref' => { ref: :user },
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'events/attendance' => {
        'event_ref' => { ref: :event, required: true },
        'attendee_ref' => { ref: :user },
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'files/file' => {
        'uploader_ref' => { ref: :user },
        'name' => :column,
        'size' => :column,
        'mime_type' => :column,
        'category' => :column,
        'ai_processing_allowed' => :column,
        'description_multiloc' => :column,
        'remote_content_url' => :upload,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'files/files_project' => {
        'file_ref' => { ref: :file, required: true },
        'project_ref' => { ref: :project, required: true },
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'files/file_attachment' => {
        'file_ref' => { ref: :file, required: true },
        'attachable_ref' => { ref: %i[project phase event idea content_builder_layout], required: true },
        'position' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      }
    }.freeze

    # Whether the export supplies the value of an attribute of this kind.
    def self.supplied?(kind)
      kind.in?(%i[custom optional]) || (kind.is_a?(Hash) && kind.key?(:record))
    end
  end
end
