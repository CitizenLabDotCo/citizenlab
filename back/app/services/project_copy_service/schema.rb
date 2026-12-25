# frozen_string_literal: true

class ProjectCopyService
  # The models and attributes that make up a project template, with how the export gets
  # the value of each attribute:
  # - `:column`: the value of the record's attribute of the same name.
  # - `:timestamp`: the same, shifted along with the other dates of the project.
  # - `:upload`: the address of the file in the record's uploader. The attribute is
  #   `remote_<uploader>_url`.
  # - `{ ref: name }`: the exported record that the `<attribute>_id` column points to.
  #   `name` is the name the export stores those records under. With `optional: true`
  #   the attribute is left out of a record whose column is empty.
  module Schema # rubocop:disable Metrics/ModuleLength
    ATTRIBUTES = {
      'polls/option' => {
        'question_ref' => { ref: :poll_question },
        'title_multiloc' => :column,
        'ordering' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'custom_form' => {
        'participation_context_ref' => { ref: %i[project phase] },
        'print_start_multiloc' => :column,
        'print_end_multiloc' => :column,
        'print_personal_data_fields' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'custom_field_option' => {
        'custom_field_ref' => { ref: :custom_field },
        'key' => :column,
        'title_multiloc' => :column,
        'ordering' => :column,
        'other' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'custom_field_option_image' => {
        'custom_field_option_ref' => { ref: :custom_field_option },
        'remote_image_url' => :upload,
        'ordering' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'custom_field_matrix_statement' => {
        'custom_field_ref' => { ref: :custom_field },
        'title_multiloc' => :column,
        'key' => :column,
        'ordering' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'form_logic_jump' => {
        'form_ref' => { ref: :custom_form },
        'page_ref' => { ref: :custom_field },
        'position' => :column,
        'match' => :column,
        'target_page_ref' => { ref: :custom_field },
        'target_end' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'form_logic_next_page' => {
        'form_ref' => { ref: :custom_form },
        'page_ref' => { ref: :custom_field },
        'target_page_ref' => { ref: :custom_field },
        'target_end' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'form_logic_field_rule' => {
        'form_ref' => { ref: :custom_form },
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
        'condition_ref' => { ref: :form_logic_condition },
        'option_ref' => { ref: :custom_field_option },
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'permission' => {
        'action' => :column,
        'permitted_by' => :column,
        'permission_scope_ref' => { ref: :phase },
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
        'phase_ref' => { ref: :phase },
        'title_multiloc' => :column,
        'ordering' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp,
        'question_type' => :column,
        'max_options' => :column
      },
      'volunteering/cause' => {
        'phase_ref' => { ref: :phase },
        'title_multiloc' => :column,
        'description_multiloc' => :column,
        'remote_image_url' => :upload,
        'ordering' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'custom_maps/layer' => {
        'map_config_ref' => { ref: :maps_map_config },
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
        'project_ref' => { ref: :project },
        'parent_ref' => { ref: :input_topic },
        'title_multiloc' => :column,
        'description_multiloc' => :column,
        'icon' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'event_image' => {
        'event_ref' => { ref: :event },
        'remote_image_url' => :upload,
        'alt_text_multiloc' => :column,
        'ordering' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'basket' => {
        'submitted_at' => :timestamp,
        'user_ref' => { ref: :user },
        'phase_ref' => { ref: :phase },
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'baskets_idea' => {
        'basket_ref' => { ref: :basket },
        'idea_ref' => { ref: :idea },
        'votes' => :column
      },
      'idea_image' => {
        'idea_ref' => { ref: :idea },
        'remote_image_url' => :upload,
        'ordering' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'ideas_phase' => {
        'idea_ref' => { ref: :idea },
        'phase_ref' => { ref: :phase },
        'baskets_count' => :column,
        'votes_count' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'official_feedback' => {
        'idea_ref' => { ref: :idea },
        'user_ref' => { ref: :user },
        'body_multiloc' => :column,
        'author_multiloc' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'cosponsorship' => {
        'idea_ref' => { ref: :idea },
        'user_ref' => { ref: :user },
        'status' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'reaction' => {
        'reactable_ref' => { ref: %i[idea comment] },
        'user_ref' => { ref: :user },
        'mode' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'follower' => {
        'followable_ref' => { ref: %i[project idea] },
        'user_ref' => { ref: :user },
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'volunteering/volunteer' => {
        'cause_ref' => { ref: :volunteering_cause },
        'user_ref' => { ref: :user },
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'events/attendance' => {
        'event_ref' => { ref: :event },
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
        'file_ref' => { ref: :file },
        'project_ref' => { ref: :project },
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'files/file_attachment' => {
        'file_ref' => { ref: :file },
        'attachable_ref' => { ref: %i[project phase event idea content_builder_layout] },
        'position' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'custom_field_answer' => {
        'answerable_ref' => { ref: %i[idea user] },
        'custom_field_ref' => { ref: :custom_field },
        'key' => :column,
        'value' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp
      },
      'comment' => {
        'author_ref' => { ref: :user },
        'author_hash' => :column,
        'anonymous' => :column,
        'idea_ref' => { ref: :idea },
        'body_multiloc' => :column,
        'created_at' => :timestamp,
        'updated_at' => :timestamp,
        'publication_status' => :column,
        'body_updated_at' => :timestamp,
        'parent_ref' => { ref: :comment, optional: true }
      }
    }.freeze
  end
end
