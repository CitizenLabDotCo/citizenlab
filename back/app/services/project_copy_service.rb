# frozen_string_literal: true

class ProjectCopyService < TemplateService # rubocop:disable Metrics/ClassLength
  def import(template, folder: nil, local_copy: false)
    fix_project_slugs_in_template!(template)
    drop_unmatchable_registration_fields!(template)
    # No translation required if it's a local copy
    template, translate_logs = MultiTenancy::Templates::Utils.translate_and_fix_locales(template) unless local_copy

    created_objects_ids = ActiveRecord::Base.transaction do
      tenant_deserializer.deserialize(
        template,
        validate: false,
        local_copy: local_copy,
        reuse_by: { 'CustomField' => MultiTenancy::Templates::ReuseMatchers.registration_custom_field }
      ).tap { |ids| remap_layout_file_ids!(template, ids) }
    end

    project = Project.find(created_objects_ids['Project'].first)
    project.set_default_input_topics! if !local_copy
    project.update! folder: folder if folder

    # Log to a project import if this is a copy from another platform
    unless local_copy
      import_log = ["Copied project: #{project.title_multiloc.values.first}"]
      import_log << "Translated strings: #{translate_logs[:strings]}"
      import_log << "Translated chars: #{translate_logs[:chars]}"
      import_log << "Models translated - #{translate_logs[:models].map { |k, v| "#{k}: #{v}" }.join(', ')}"
      BulkImportIdeas::ProjectImport.create!(project: project, log: import_log, import_type: 'project_copy')
    end

    project
  end

  def export( # rubocop:disable Metrics/ParameterLists
    project,
    local_copy: false,
    include_ideas: false,
    max_ideas: nil,
    anonymize_users: true,
    shift_timestamps: 0,
    new_slug: nil,
    new_title_multiloc: nil,
    timeline_start_at: nil,
    new_publication_status: nil,
    space_id: nil
  )
    include_ideas = false if local_copy
    max_ideas = max_ideas.presence&.to_i
    @include_ideas = include_ideas
    @anonymize_users = anonymize_users
    @anonymized_answers_by_user = {}
    @local_copy = local_copy
    @project = project
    @project_map_configs = project_map_configs
    @template = { 'models' => {} }
    new_slug = SlugService.new.generate_slug(nil, new_slug) if new_slug

    # TODO: deal with linking idea_statuses, custom field values and maybe areas and groups
    @template['models']['project']                       = yml_projects new_slug: new_slug, new_publication_status: new_publication_status, new_title_multiloc: new_title_multiloc, space_id: space_id, shift_timestamps: shift_timestamps
    @template['models']['project_image']                 = yml_project_images shift_timestamps: shift_timestamps
    @template['models']['phase']                         = yml_phases timeline_start_at: timeline_start_at, shift_timestamps: shift_timestamps
    export_custom_forms(shift_timestamps)
    @template['models']['permission']                    = yml_permissions shift_timestamps: shift_timestamps
    @template['models']['polls/question']                = yml_poll_questions shift_timestamps: shift_timestamps
    @template['models']['polls/option']                  = yml_poll_options shift_timestamps: shift_timestamps
    @template['models']['volunteering/cause']            = yml_volunteering_causes shift_timestamps: shift_timestamps
    @template['models']['custom_maps/map_config']        = yml_maps_map_configs shift_timestamps: shift_timestamps
    @template['models']['custom_maps/layer']             = yml_maps_layers shift_timestamps: shift_timestamps
    @template['models']['input_topic']                   = yml_input_topics(shift_timestamps: shift_timestamps)

    @template['models']['content_builder/layout'], layout_images_mapping = yml_content_builder_layouts shift_timestamps: shift_timestamps
    @template['models']['content_builder/layout_image'] = yml_content_builder_layout_images layout_images_mapping, shift_timestamps: shift_timestamps

    unless local_copy
      @template['models']['event'] = yml_events shift_timestamps: shift_timestamps
      @template['models']['event_image'] = yml_event_images shift_timestamps: shift_timestamps
    end

    if include_ideas
      limit_num_ideas = max_ideas && @project.ideas.published.count > max_ideas
      exported_ideas = limit_num_ideas ? @project.ideas.published.sample(max_ideas) : @project.ideas.published

      @template['models']['user']                   = yml_users anonymize_users, exported_ideas, limit_num_ideas, shift_timestamps: shift_timestamps
      @template['models']['idea']                   = yml_ideas exported_ideas, shift_timestamps: shift_timestamps
      @template['models']['basket']                 = yml_baskets shift_timestamps: shift_timestamps
      @template['models']['baskets_idea']           = yml_baskets_ideas exported_ideas
      @template['models']['idea_image']             = yml_idea_images exported_ideas, shift_timestamps: shift_timestamps
      @template['models']['ideas_phase']            = yml_ideas_phases exported_ideas, shift_timestamps: shift_timestamps
      @template['models']['comment']                = yml_comments exported_ideas, shift_timestamps: shift_timestamps
      @template['models']['official_feedback']      = yml_official_feedback exported_ideas, shift_timestamps: shift_timestamps
      @template['models']['cosponsorship']          = yml_cosponsorships exported_ideas, shift_timestamps: shift_timestamps
      @template['models']['reaction']               = yml_reactions exported_ideas, shift_timestamps: shift_timestamps
      @template['models']['follower']               = yml_followers exported_ideas, shift_timestamps: shift_timestamps
      @template['models']['custom_field_answer']    = yml_custom_field_answers exported_ideas, shift_timestamps: shift_timestamps
      @template['models']['volunteering/volunteer'] = yml_volunteers shift_timestamps: shift_timestamps
      @template['models']['events/attendance']      = yml_attendances shift_timestamps: shift_timestamps
    end

    # Files Emitted last so every possible attachable (project/phase/event/idea/layout) and uploader is
    # already registered. File records first, then the join + attachments that reference them.
    @template['models']['files/file']            = yml_files shift_timestamps: shift_timestamps
    @template['models']['files/files_project']   = yml_files_projects shift_timestamps: shift_timestamps
    @template['models']['files/file_attachment'] = yml_file_attachments shift_timestamps: shift_timestamps

    @template
  end

  private

  def tenant_deserializer
    # `save_temp_remote_urls: false` because if we store images on another domain (URLs point to another domain),
    # it's not possible to fetch these images by JS.
    # Currently, we fetch them by JS on Back Office to preview images.
    @tenant_deserializer ||= MultiTenancy::Templates::TenantDeserializer.new(
      save_temp_remote_urls: false
    )
  end

  def yml_content_builder_layouts(shift_timestamps: 0)
    layout_images_mapping = {}

    layouts = ContentBuilder::Layout.where(content_buildable_id: @project.id).map do |layout|
      yml_layout = {
        'content_buildable_ref' => lookup_ref(layout.content_buildable_id, :project),
        'content_buildable_type' => layout.content_buildable_type,
        'code' => layout.code,
        'enabled' => layout.enabled,
        'craftjs_json' => map_codes(layout.craftjs_json, layout_images_mapping),
        'created_at' => shift_timestamp(layout.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(layout.updated_at, shift_timestamps)&.iso8601
      }
      store_ref yml_layout, layout.id, :content_builder_layout
      yml_layout
    end

    [layouts, layout_images_mapping]
  end

  def yml_content_builder_layout_images(layout_images_mapping, shift_timestamps: 0)
    source_image_codes = layout_images_mapping.keys.map(&:to_s)

    ContentBuilder::LayoutImage.where(code: source_image_codes).map do |image|
      yml_layout_image = {
        'code' => layout_images_mapping[image.code],
        'remote_image_url' => image.image_url,
        'created_at' => shift_timestamp(image.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(image.updated_at, shift_timestamps)&.iso8601
      }
      store_ref yml_layout_image, image.id, :content_builder_layout_image
      yml_layout_image
    end
  end

  def yml_custom_forms(shift_timestamps: 0)
    ([@project.custom_form] + @project.phases.map(&:custom_form)).compact.map do |cf|
      yml_custom_form = {
        'participation_context_ref' => lookup_ref(cf.participation_context_id, %i[project phase]),
        'print_start_multiloc' => cf.print_start_multiloc,
        'print_end_multiloc' => cf.print_end_multiloc,
        'print_personal_data_fields' => cf.print_personal_data_fields,
        'created_at' => shift_timestamp(cf.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(cf.updated_at, shift_timestamps)&.iso8601
      }
      store_ref yml_custom_form, cf.id, :custom_form
      yml_custom_form
    end
  end

  # Registration fields (and their answers) ride along only as ref targets for anonymized
  # demographics; ones the target can't match are dropped before deserialization, never created.
  def drop_unmatchable_registration_fields!(template)
    fields = template.dig('models', 'custom_field') || []
    kept, dropped = fields.partition { |field| keep_custom_field?(field) }
    return if dropped.empty?

    template['models']['custom_field'] = kept
    answers = template.dig('models', 'custom_field_answer') || []
    # A ref holds the field entry itself, not a copy with equal values — YAML anchors keep it that way.
    template['models']['custom_field_answer'] = answers.reject do |answer|
      dropped.any? { |field| answer['custom_field_ref'].equal?(field) }
    end
  end

  def keep_custom_field?(field_attrs)
    case field_attrs['resource_type']
    when 'CustomForm' then true
    when 'User' then MultiTenancy::Templates::ReuseMatchers.registration_custom_field.call(field_attrs, CustomField).present?
    else raise "Unexpected custom_field resource_type in project copy template: #{field_attrs['resource_type'].inspect}"
    end
  end

  def yml_custom_fields(shift_timestamps: 0)
    custom_form_ids = ([@project.custom_form_id] + @project.phases.map(&:custom_form_id)).compact
    fields = CustomField.where(resource: custom_form_ids).to_a
    fields += exported_registration_fields if @include_ideas
    fields.map do |field|
      yml_custom_field = {
        'resource_ref' => field.resource_id && lookup_ref(field.resource_id, :custom_form),
        'resource_type' => field.resource_type,
        'key' => field.key,
        'input_type' => field.input_type,
        'title_multiloc' => field.title_multiloc,
        'description_multiloc' => field.description_multiloc,
        'ordering' => field.ordering,
        'created_at' => shift_timestamp(field.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(field.updated_at, shift_timestamps)&.iso8601,
        'enabled' => field.enabled,
        'required' => field.required,
        'code' => field.code,
        'hidden' => field.hidden,
        'maximum' => field.maximum,
        'min_characters' => field.min_characters,
        'max_characters' => field.max_characters,
        'ask_follow_up' => field.ask_follow_up,
        'question_category' => field.question_category,
        'include_in_printed_form' => field.include_in_printed_form,
        'answers_visible_to' => field.answers_visible_to,
        'show_as_filter' => field.show_as_filter,
        'linear_scale_label_1_multiloc' => field.linear_scale_label_1_multiloc,
        'linear_scale_label_2_multiloc' => field.linear_scale_label_2_multiloc,
        'linear_scale_label_3_multiloc' => field.linear_scale_label_3_multiloc,
        'linear_scale_label_4_multiloc' => field.linear_scale_label_4_multiloc,
        'linear_scale_label_5_multiloc' => field.linear_scale_label_5_multiloc,
        'linear_scale_label_6_multiloc' => field.linear_scale_label_6_multiloc,
        'linear_scale_label_7_multiloc' => field.linear_scale_label_7_multiloc,
        'linear_scale_label_8_multiloc' => field.linear_scale_label_8_multiloc,
        'linear_scale_label_9_multiloc' => field.linear_scale_label_9_multiloc,
        'linear_scale_label_10_multiloc' => field.linear_scale_label_10_multiloc,
        'linear_scale_label_11_multiloc' => field.linear_scale_label_11_multiloc,
        'select_count_enabled' => field.select_count_enabled,
        'maximum_select_count' => field.maximum_select_count,
        'minimum_select_count' => field.minimum_select_count,
        'random_option_ordering' => field.random_option_ordering,
        'dropdown_layout' => field.dropdown_layout,
        'page_layout' => field.page_layout,
        'page_button_link' => field.page_button_link,
        'page_button_label_multiloc' => field.page_button_label_multiloc,
        'text_images_attributes' => field.text_images.map do |text_image|
          {
            'imageable_field' => text_image.imageable_field,
            'remote_image_url' => text_image.image_url,
            'text_reference' => text_image.text_reference,
            'created_at' => text_image.created_at.to_s,
            'updated_at' => text_image.updated_at.to_s
          }
        end
      }
      store_ref yml_custom_field, field.id, :custom_field
      yml_custom_field
    end
  end

  def yml_custom_field_options(shift_timestamps: 0)
    custom_form_ids = ([@project.custom_form_id] + @project.phases.map(&:custom_form_id)).compact
    CustomFieldOption.where(custom_field: CustomField.where(resource: custom_form_ids)).map do |c|
      yml_custom_field_option = {
        'custom_field_ref' => lookup_ref(c.custom_field_id, :custom_field),
        'key' => c.key,
        'title_multiloc' => c.title_multiloc,
        'ordering' => c.ordering,
        'other' => c.other,
        'created_at' => shift_timestamp(c.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(c.updated_at, shift_timestamps)&.iso8601
      }
      store_ref yml_custom_field_option, c.id, :custom_field_option
      yml_custom_field_option
    end
  end

  def yml_custom_field_option_images(shift_timestamps: 0)
    custom_form_ids = ([@project.custom_form_id] + @project.phases.map(&:custom_form_id)).compact
    CustomFieldOption.where(custom_field: CustomField.where(resource: custom_form_ids))
      .flat_map(&:image).compact.map do |image|
      {
        'custom_field_option_ref' => lookup_ref(image.custom_field_option_id, :custom_field_option),
        'remote_image_url' => image.image_url,
        'ordering' => image.ordering,
        'created_at' => shift_timestamp(image.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(image.updated_at, shift_timestamps)&.iso8601
      }
    end
  end

  def yml_custom_field_statements(shift_timestamps: 0)
    custom_form_ids = ([@project.custom_form_id] + @project.phases.map(&:custom_form_id)).compact
    CustomFieldMatrixStatement.where(custom_field: CustomField.where(resource: custom_form_ids)).map do |statement|
      yml_statement = {
        'custom_field_ref' => lookup_ref(statement.custom_field_id, :custom_field),
        'title_multiloc' => statement.title_multiloc,
        'key' => statement.key,
        'ordering' => statement.ordering,
        'created_at' => shift_timestamp(statement.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(statement.updated_at, shift_timestamps)&.iso8601
      }
      store_ref yml_statement, statement.id, :custom_field_matrix_statement
      yml_statement
    end
  end

  # The project's forms, with their fields and logic.
  def export_custom_forms(shift_timestamps)
    @template['models']['custom_form']                   = yml_custom_forms shift_timestamps: shift_timestamps
    @template['models']['custom_field']                  = yml_custom_fields shift_timestamps: shift_timestamps
    @template['models']['custom_field_option']           = yml_custom_field_options shift_timestamps: shift_timestamps
    @template['models']['custom_field_option_image']     = yml_custom_field_option_images shift_timestamps: shift_timestamps
    @template['models']['custom_field_matrix_statement'] = yml_custom_field_statements shift_timestamps: shift_timestamps
    @template['models']['form_logic_jump']               = yml_form_logic_jumps shift_timestamps: shift_timestamps
    @template['models']['form_logic_next_page']          = yml_form_logic_next_pages shift_timestamps: shift_timestamps
    @template['models']['form_logic_field_rule']         = yml_form_logic_field_rules shift_timestamps: shift_timestamps
    @template['models']['form_logic_condition']          = yml_form_logic_conditions shift_timestamps: shift_timestamps
    @template['models']['form_logic_condition_option']   = yml_form_logic_condition_options shift_timestamps: shift_timestamps
  end

  def yml_form_logic_jumps(shift_timestamps: 0)
    FormLogicJump.where(form_id: copied_custom_form_ids).map do |jump|
      yml_jump = {
        'form_ref' => lookup_ref(jump.form_id, :custom_form),
        'page_ref' => lookup_ref(jump.page_id, :custom_field),
        'position' => jump.position,
        'match' => jump.match,
        'target_page_ref' => lookup_ref(jump.target_page_id, :custom_field),
        'target_end' => jump.target_end,
        'created_at' => shift_timestamp(jump.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(jump.updated_at, shift_timestamps)&.iso8601
      }
      store_ref yml_jump, jump.id, :form_logic_jump
      yml_jump
    end
  end

  def yml_form_logic_next_pages(shift_timestamps: 0)
    FormLogicNextPage.where(form_id: copied_custom_form_ids).map do |next_page|
      {
        'form_ref' => lookup_ref(next_page.form_id, :custom_form),
        'page_ref' => lookup_ref(next_page.page_id, :custom_field),
        'target_page_ref' => lookup_ref(next_page.target_page_id, :custom_field),
        'target_end' => next_page.target_end,
        'created_at' => shift_timestamp(next_page.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(next_page.updated_at, shift_timestamps)&.iso8601
      }
    end
  end

  def yml_form_logic_field_rules(shift_timestamps: 0)
    FormLogicFieldRule.where(form_id: copied_custom_form_ids).map do |rule|
      yml_rule = {
        'form_ref' => lookup_ref(rule.form_id, :custom_form),
        'field_ref' => lookup_ref(rule.field_id, :custom_field),
        'action' => rule.action,
        'match' => rule.match,
        'created_at' => shift_timestamp(rule.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(rule.updated_at, shift_timestamps)&.iso8601
      }
      store_ref yml_rule, rule.id, :form_logic_field_rule
      yml_rule
    end
  end

  def yml_form_logic_conditions(shift_timestamps: 0)
    copied_logic_conditions.map do |condition|
      yml_condition = {
        'jump_ref' => lookup_ref(condition.jump_id, :form_logic_jump),
        'field_rule_ref' => lookup_ref(condition.field_rule_id, :form_logic_field_rule),
        'position' => condition.position,
        'operator' => condition.operator,
        'source_field_ref' => lookup_ref(condition.source_field_id, :custom_field),
        'source_statement_ref' => lookup_ref(condition.source_statement_id, :custom_field_matrix_statement),
        'value' => condition.value,
        'created_at' => shift_timestamp(condition.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(condition.updated_at, shift_timestamps)&.iso8601
      }
      store_ref yml_condition, condition.id, :form_logic_condition
      yml_condition
    end
  end

  def yml_form_logic_condition_options(shift_timestamps: 0)
    FormLogicConditionOption.where(condition: copied_logic_conditions).map do |link|
      {
        'condition_ref' => lookup_ref(link.condition_id, :form_logic_condition),
        'option_ref' => lookup_ref(link.option_id, :custom_field_option),
        'created_at' => shift_timestamp(link.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(link.updated_at, shift_timestamps)&.iso8601
      }
    end
  end

  def copied_logic_conditions
    FormLogicCondition
      .where(jump_id: FormLogicJump.where(form_id: copied_custom_form_ids).select(:id))
      .or(FormLogicCondition.where(field_rule_id: FormLogicFieldRule.where(form_id: copied_custom_form_ids).select(:id)))
  end

  def copied_custom_form_ids
    ([@project.custom_form_id] + @project.phases.map(&:custom_form_id)).compact
  end

  def yml_projects(shift_timestamps: 0, new_slug: nil, new_title_multiloc: nil, new_publication_status: nil, space_id: nil)
    yml_project = {
      'title_multiloc' => new_title_multiloc || @project.title_multiloc,
      'created_at' => shift_timestamp(@project.created_at, shift_timestamps)&.iso8601,
      'updated_at' => shift_timestamp(@project.updated_at, shift_timestamps)&.iso8601,
      'remote_header_bg_url' => @project.header_bg_url,
      'visible_to' => @project.visible_to,
      'description_preview_multiloc' => @project.description_preview_multiloc,
      'admin_publication_attributes' => { 'publication_status' => new_publication_status || @project.admin_publication.publication_status },
      'text_images_attributes' => @project.text_images.map do |text_image|
        {
          'imageable_field' => text_image.imageable_field,
          'remote_image_url' => text_image.image_url,
          'text_reference' => text_image.text_reference,
          'created_at' => text_image.created_at.to_s,
          'updated_at' => text_image.updated_at.to_s
        }
      end,
      'include_all_areas' => @project.include_all_areas,
      'hidden' => @project.hidden,
      'live_auto_input_topics_enabled' => @project.live_auto_input_topics_enabled,
      'header_bg_alt_text_multiloc' => @project.header_bg_alt_text_multiloc,
      'internal_role' => @project.internal_role,
      'listed' => @project.listed,
      'track_participation_location' => @project.track_participation_location,
      'track_participation_device' => @project.track_participation_device,
      # Set as given: nil puts the copy at the root, outside any space.
      'space_id' => space_id
    }
    yml_project['slug'] = new_slug if new_slug.present?
    store_ref yml_project, @project.id, :project
    [yml_project]
  end

  # Exports the project's card image, if its file is still there.
  def yml_project_images(shift_timestamps: 0)
    @project.project_images.filter_map do |p|
      image_url = exportable_image_url(p.image)
      # avoid creating an empty project_image record if the image is missing (e.g. deleted from S3)
      next if image_url.blank?

      {
        'project_ref' => lookup_ref(p.project_id, :project),
        'remote_image_url' => image_url,
        'alt_text_multiloc' => p.alt_text_multiloc,
        'created_at' => shift_timestamp(p.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(p.updated_at, shift_timestamps)&.iso8601
      }
    end
  end

  def yml_phases(shift_timestamps: 0, timeline_start_at: nil)
    if timeline_start_at && @project.phases.first
      kickoff_date = @project.phases.first.start_at.to_date
      timeline_start_date = timeline_start_at.in_time_zone.to_date
      shift_timestamps = (timeline_start_date - kickoff_date)
    end

    @project.phases.map do |phase|
      yml_phase = {
        'project_ref' => lookup_ref(phase.project_id, :project),
        'title_multiloc' => phase.title_multiloc,
        'description_multiloc' => phase.description_multiloc,
        'start_at' => shift_timestamp(phase.start_at, shift_timestamps, leave_blank: false)&.iso8601,
        'end_at' => shift_timestamp(phase.end_at, shift_timestamps, leave_blank: false)&.iso8601,
        'created_at' => shift_timestamp(phase.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(phase.updated_at, shift_timestamps)&.iso8601,
        'text_images_attributes' => phase.text_images.map do |ti|
                                      {
                                        'imageable_field' => ti.imageable_field,
                                        'remote_image_url' => ti.image_url,
                                        'text_reference' => ti.text_reference,
                                        'created_at' => ti.created_at.to_s,
                                        'updated_at' => ti.updated_at.to_s
                                      }
                                    end,
        'presentation_mode' => phase.presentation_mode,
        'available_views' => phase.available_views,
        'participation_method' => phase.participation_method,
        'submission_enabled' => phase.submission_enabled,
        'commenting_enabled' => phase.commenting_enabled,
        'reacting_enabled' => phase.reacting_enabled,
        'reacting_like_method' => phase.reacting_like_method,
        'reacting_like_limited_max' => phase.reacting_like_limited_max,
        'reacting_dislike_enabled' => phase.reacting_dislike_enabled,
        'reacting_dislike_method' => phase.reacting_dislike_method,
        'reacting_dislike_limited_max' => phase.reacting_dislike_limited_max,
        'poll_anonymous' => phase.poll_anonymous,
        'ideas_order' => phase.ideas_order,
        'input_term' => phase.input_term,
        'baskets_count' => @local_copy || !@include_ideas ? 0 : phase.baskets_count,
        'votes_count' => @local_copy || !@include_ideas ? 0 : phase.votes_count,
        'prescreening_mode' => phase.prescreening_mode,
        'expire_days_limit' => phase.expire_days_limit,
        'reacting_threshold' => phase.reacting_threshold,
        'allow_anonymous_participation' => phase.allow_anonymous_participation,
        'draft_description_multiloc' => phase.draft_description_multiloc,
        'manual_voters_amount' => phase.manual_voters_amount,
        'manual_voters_last_updated_at' => shift_timestamp(phase.manual_voters_last_updated_at, shift_timestamps)&.iso8601,
        'manual_voters_last_updated_by_ref' => lookup_ref(phase.manual_voters_last_updated_by_id, :user),
        'similarity_enabled' => phase.similarity_enabled,
        'similarity_threshold_body' => phase.similarity_threshold_body,
        'similarity_threshold_title' => phase.similarity_threshold_title,
        'voting_filtering_enabled' => phase.voting_filtering_enabled,
        'voting_term_plural_multiloc' => phase.voting_term_plural_multiloc,
        'voting_term_singular_multiloc' => phase.voting_term_singular_multiloc,
        'placement_type' => phase.placement_type
      }
      if yml_phase['participation_method'] == 'voting'
        yml_phase['voting_method'] = phase.voting_method
        yml_phase['voting_max_total'] = phase.voting_max_total
        yml_phase['voting_min_total'] = phase.voting_min_total
        yml_phase['voting_max_votes_per_idea'] = phase.voting_max_votes_per_idea
        yml_phase['voting_min_selected_options'] = phase.voting_min_selected_options
        yml_phase['vote_term'] = phase.vote_term
        yml_phase['autoshare_results_enabled'] = phase.autoshare_results_enabled
      end

      if yml_phase['participation_method'] == 'survey'
        yml_phase['survey_embed_url'] = phase.survey_embed_url
        yml_phase['survey_service'] = phase.survey_service
      end

      if yml_phase['participation_method'] == 'document_annotation'
        yml_phase['document_annotation_embed_url'] = phase.document_annotation_embed_url
      end

      if phase.pmethod.supports_survey_form?
        yml_phase['native_survey_title_multiloc'] = phase.native_survey_title_multiloc
        yml_phase['native_survey_button_multiloc'] = phase.native_survey_button_multiloc
        yml_phase['allow_multiple_responses'] = phase.allow_multiple_responses
      end

      if phase.pmethod.supports_survey_popup?
        yml_phase['survey_popup_frequency'] = phase.survey_popup_frequency
        yml_phase['survey_popup_homepage_enabled'] = phase.survey_popup_homepage_enabled
        yml_phase['survey_popup_custom_page_enabled'] = phase.survey_popup_custom_page_enabled
        yml_phase['survey_popup_after_event_enabled'] = phase.survey_popup_after_event_enabled
        yml_phase['survey_popup_after_vote_enabled'] = phase.survey_popup_after_vote_enabled
      end

      store_ref yml_phase, phase.id, :phase
      yml_phase
    end
  end

  def yml_poll_questions(shift_timestamps: 0)
    Polls::Question.where(phase: Phase.where(project: @project)).map do |q|
      yml_question = {
        'phase_ref' => lookup_ref(q.phase_id, %i[phase]),
        'title_multiloc' => q.title_multiloc,
        'ordering' => q.ordering,
        'created_at' => shift_timestamp(q.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(q.updated_at, shift_timestamps)&.iso8601,
        'question_type' => q.question_type,
        'max_options' => q.max_options
      }
      store_ref yml_question, q.id, :poll_question
      yml_question
    end
  end

  def yml_poll_options(shift_timestamps: 0)
    Polls::Option.left_outer_joins(:question).where(polls_questions: { phase: Phase.where(project: @project) }).map do |o|
      yml_option = {
        'question_ref' => lookup_ref(o.question_id, :poll_question),
        'title_multiloc' => o.title_multiloc,
        'ordering' => o.ordering,
        'created_at' => shift_timestamp(o.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(o.updated_at, shift_timestamps)&.iso8601
      }
      store_ref yml_option, o.id, :poll_option
      yml_option
    end
  end

  def yml_volunteering_causes(shift_timestamps: 0)
    Volunteering::Cause.where(phase: Phase.where(project: @project)).map do |c|
      yml_cause = {
        'phase_ref' => lookup_ref(c.phase_id, %i[phase]),
        'title_multiloc' => c.title_multiloc,
        'description_multiloc' => c.description_multiloc,
        'remote_image_url' => c.image_url,
        'ordering' => c.ordering,
        'created_at' => shift_timestamp(c.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(c.updated_at, shift_timestamps)&.iso8601
      }
      store_ref yml_cause, c.id, :volunteering_cause
      yml_cause
    end
  end

  def yml_maps_map_configs(shift_timestamps: 0)
    @project_map_configs.map do |map_config|
      yml_map_config = {
        'mappable_ref' => lookup_ref(map_config.mappable_id, %i[project custom_field]),
        'center_geojson' => map_config.center_geojson,
        'zoom_level' => map_config.zoom_level&.to_f,
        'tile_provider' => map_config.tile_provider,
        'esri_web_map_id' => map_config.esri_web_map_id,
        'esri_base_map_id' => map_config.esri_base_map_id,
        'created_at' => shift_timestamp(map_config.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(map_config.updated_at, shift_timestamps)&.iso8601
      }
      store_ref yml_map_config, map_config.id, :maps_map_config
      yml_map_config
    end
  end

  def yml_maps_layers(shift_timestamps: 0)
    layers = @project_map_configs.map(&:layers).flatten

    layers.map do |layer|
      yml_layer = {
        'map_config_ref' => lookup_ref(layer.map_config_id, :maps_map_config),
        'type' => layer.type,
        'layer_url' => layer.layer_url,
        'title_multiloc' => layer.title_multiloc,
        'geojson' => layer.geojson,
        'default_enabled' => layer.default_enabled,
        'marker_svg_url' => layer.marker_svg_url,
        'ordering' => layer.ordering,
        'created_at' => shift_timestamp(layer.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(layer.updated_at, shift_timestamps)&.iso8601
      }
      yml_layer
    end
  end

  def yml_input_topics(shift_timestamps: 0)
    @project.input_topics.order(:lft).map do |topic|
      yml_topic = {
        'project_ref' => lookup_ref(topic.project_id, :project),
        'parent_ref' => lookup_ref(topic.parent_id, :input_topic),
        'title_multiloc' => topic.title_multiloc,
        'description_multiloc' => topic.description_multiloc,
        'icon' => topic.icon,
        'created_at' => shift_timestamp(topic.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(topic.updated_at, shift_timestamps)&.iso8601
      }
      store_ref yml_topic, topic.id, :input_topic
      yml_topic
    end
  end

  def yml_users(anonymize_users, exported_ideas, limit_num_ideas, shift_timestamps: 0)
    service = AnonymizeUserService.new
    user_ids = []
    idea_ids = exported_ideas.pluck(:id)
    user_ids += Idea.where(id: idea_ids).pluck(:author_id)
    comment_ids = Comment.where(idea_id: idea_ids).ids
    user_ids += Comment.where(id: comment_ids).pluck(:author_id)
    reaction_ids = Reaction.where(reactable_id: [idea_ids + comment_ids]).ids
    user_ids += Reaction.where(id: reaction_ids).pluck(:user_id)
    user_ids += Basket.joins(:baskets_ideas).where(baskets_ideas: { idea_id: idea_ids }).pluck(:user_id)
    user_ids += OfficialFeedback.where(idea_id: idea_ids).pluck(:user_id)
    user_ids += Cosponsorship.where(idea_id: idea_ids).pluck(:user_id)
    user_ids += Follower.where(followable_id: ([@project.id] + idea_ids)).pluck(:user_id) unless limit_num_ideas
    user_ids += Volunteering::Volunteer.where(cause: Volunteering::Cause.where(phase: Phase.where(project: @project))).pluck :user_id
    user_ids += Events::Attendance.where(event: @project.events).pluck :attendee_id
    user_ids += @project.files.pluck(:uploader_id)

    @user_ids = user_ids.uniq # set globally so we can restrict follower export later
    User.where(id: @user_ids).map do |user|
      yml_user = if anonymize_users
        answers = service.anonymized_answers(user: user)
        @anonymized_answers_by_user[user.id] = answers
        attributes = service.anonymized_attributes AppConfiguration.instance.settings('core', 'locales'), answers: answers, user: user
        # Templates hold plain data only, so timestamps are written as strings.
        attributes.merge(
          'registration_completed_at' => attributes['registration_completed_at']&.iso8601,
          'created_at' => attributes['created_at']&.iso8601
        )
      else
        yml_user_from user, shift_timestamps
      end
      store_ref yml_user, user.id, :user
      yml_user
    end
  end

  def yml_user_from(user, shift_timestamps)
    {
      'email' => user.email,
      'password_digest' => user.password_digest,
      'created_at' => shift_timestamp(user.created_at, shift_timestamps)&.iso8601,
      'updated_at' => shift_timestamp(user.updated_at, shift_timestamps)&.iso8601,
      'remote_avatar_url' => user.avatar_url,
      'first_name' => user.first_name,
      'last_name' => user.last_name,
      'locale' => user.locale,
      'bio_multiloc' => user.bio_multiloc,
      'registration_completed_at' => shift_timestamp(user.registration_completed_at, shift_timestamps)&.iso8601,
      'verified' => user.verified,
      'block_start_at' => user.block_start_at&.iso8601,
      'block_end_at' => user.block_end_at&.iso8601,
      'block_reason' => user.block_reason,
      'unique_code' => user.unique_code
    }.tap do |yml_user|
      unless yml_user['password_digest']
        yml_user['password'] = SecureRandom.urlsafe_base64 32
      end
    end
  end

  def yml_baskets(shift_timestamps: 0)
    phase_ids = @project.phases.ids
    Basket.where(phase_id: phase_ids).map do |b|
      yml_basket = {
        'submitted_at' => shift_timestamp(b.submitted_at, shift_timestamps)&.iso8601,
        'user_ref' => lookup_ref(b.user_id, :user),
        'phase_ref' => lookup_ref(b.phase_id, %i[phase]),
        'created_at' => shift_timestamp(b.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(b.updated_at, shift_timestamps)&.iso8601
      }
      store_ref yml_basket, b.id, :basket
      yml_basket
    end
  end

  def yml_events(shift_timestamps: 0)
    @project.events.map do |event|
      yml_event = {
        'project_ref' => lookup_ref(event.project_id, :project),
        'title_multiloc' => event.title_multiloc,
        'description_multiloc' => event.description_multiloc,
        'location_multiloc' => event.location_multiloc,
        'location_point_geojson' => event.location_point_geojson,
        'online_link' => event.online_link,
        'start_at' => shift_timestamp(event.start_at, shift_timestamps)&.iso8601,
        'end_at' => shift_timestamp(event.end_at, shift_timestamps)&.iso8601,
        'address_1' => event.address_1,
        'address_2_multiloc' => event.address_2_multiloc,
        'using_url' => event.using_url,
        'attend_button_multiloc' => event.attend_button_multiloc,
        'maximum_attendees' => event.maximum_attendees,
        'created_at' => shift_timestamp(event.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(event.updated_at, shift_timestamps)&.iso8601,
        'text_images_attributes' => event.text_images.map do |text_image|
          {
            'imageable_field' => text_image.imageable_field,
            'remote_image_url' => text_image.image_url,
            'text_reference' => text_image.text_reference,
            'created_at' => text_image.created_at.to_s,
            'updated_at' => text_image.updated_at.to_s
          }
        end
      }
      store_ref yml_event, event.id, :event
      yml_event
    end
  end

  def yml_event_images(shift_timestamps: 0)
    @project.events.flat_map(&:event_images).map do |image|
      {
        'event_ref' => lookup_ref(image.event_id, :event),
        'remote_image_url' => image.image_url,
        'alt_text_multiloc' => image.alt_text_multiloc,
        'ordering' => image.ordering,
        'created_at' => shift_timestamp(image.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(image.updated_at, shift_timestamps)&.iso8601
      }
    end
  end

  def yml_permissions(shift_timestamps: 0)
    permission_scope_ids = [@project.id] + @project.phases.ids
    Permission.where(permission_scope_id: permission_scope_ids).map do |p|
      yml_permission = {
        'action' => p.action,
        'permitted_by' => p.permitted_by,
        'permission_scope_ref' => lookup_ref(p.permission_scope_id, :phase),
        'custom_fields_behavior' => p.custom_fields_behavior,
        'access_denied_explanation_multiloc' => p.access_denied_explanation_multiloc,
        'everyone_tracking_enabled' => p.everyone_tracking_enabled,
        'verification_expiry' => p.verification_expiry,
        'require_confirmed_email' => p.require_confirmed_email,
        'confirmed_email_expiry' => p.confirmed_email_expiry,
        'require_name' => p.require_name,
        'require_password' => p.require_password,
        'require_verification' => p.require_verification,
        'created_at' => shift_timestamp(p.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(p.updated_at, shift_timestamps)&.iso8601,
        'user_fields_in_form' => p.user_fields_in_form,
        'user_data_collection' => p.user_data_collection,
        'require_confirmed_phone_number' => p.require_confirmed_phone_number,
        'confirmed_phone_number_expiry' => p.confirmed_phone_number_expiry
      }
      store_ref yml_permission, p.id, :permission
      yml_permission
    end
  end

  def yml_ideas(exported_ideas, shift_timestamps: 0)
    exported_ideas.map do |idea|
      yml_idea = {
        'title_multiloc' => idea.title_multiloc,
        'body_multiloc' => idea.body_multiloc,
        'publication_status' => idea.publication_status,
        'submitted_at' => shift_timestamp(idea.submitted_at, shift_timestamps)&.iso8601,
        'published_at' => shift_timestamp(idea.published_at, shift_timestamps)&.iso8601,
        'project_ref' => lookup_ref(idea.project_id, :project),
        'author_ref' => lookup_ref(idea.author_id, :user),
        'author_hash' => idea.author_hash,
        'anonymous' => idea.anonymous,
        'created_at' => shift_timestamp(idea.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(idea.updated_at, shift_timestamps)&.iso8601,
        'location_point_geojson' => idea.location_point_geojson,
        'location_description' => idea.location_description,
        'budget' => idea.budget,
        'proposed_budget' => idea.proposed_budget,
        'baskets_count' => idea.baskets_count,
        'votes_count' => idea.votes_count,
        'manual_votes_amount' => idea.manual_votes_amount,
        'manual_votes_last_updated_at' => shift_timestamp(idea.manual_votes_last_updated_at, shift_timestamps)&.iso8601,
        'manual_votes_last_updated_by_ref' => lookup_ref(idea.manual_votes_last_updated_by_id, :user),
        'text_images_attributes' => idea.text_images.map do |text_image|
          {
            'imageable_field' => text_image.imageable_field,
            'remote_image_url' => text_image.image_url,
            'text_reference' => text_image.text_reference,
            'created_at' => text_image.created_at.to_s,
            'updated_at' => text_image.updated_at.to_s
          }
        end,
        'creation_phase_ref' => lookup_ref(idea.creation_phase_id, :phase)
      }

      store_ref yml_idea, idea.id, :idea
      yml_idea
    end
  end

  # Answers whose field is not part of the template and file answers (their values reference
  # uploads by id) are not copied. Real users' registration answers are never copied; anonymized
  # users get fake demographic answers instead.
  def yml_custom_field_answers(exported_ideas, shift_timestamps: 0)
    answers = CustomFieldAnswer.where(answerable: exported_ideas)
    answers = answers.or(CustomFieldAnswer.where(answerable_type: 'User', answerable_id: @user_ids)) if !@anonymize_users
    answers = answers.includes(:custom_field)

    yml_answers = answers.filter_map do |answer|
      next if answer.custom_field&.supports_file_upload?

      custom_field_ref = lookup_ref(answer.custom_field_id, :custom_field)
      answerable_ref = lookup_ref(answer.answerable_id, %i[idea user])
      next if !custom_field_ref || !answerable_ref

      {
        'answerable_ref' => answerable_ref,
        'custom_field_ref' => custom_field_ref,
        'key' => answer.key,
        'value' => answer.value,
        'created_at' => shift_timestamp(answer.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(answer.updated_at, shift_timestamps)&.iso8601
      }
    end
    yml_answers + yml_anonymized_user_answers
  end

  def yml_anonymized_user_answers
    @anonymized_answers_by_user.flat_map do |user_id, answers|
      answers.map do |answer|
        {
          'answerable_ref' => lookup_ref(user_id, :user),
          'custom_field_ref' => lookup_ref(answer['custom_field'].id, :custom_field),
          'key' => answer['custom_field'].key,
          'value' => answer['value']
        }
      end
    end
  end

  def exported_registration_fields
    @exported_registration_fields ||= if @anonymize_users
      CustomField.registration.where(code: AnonymizeUserService::DEMOGRAPHIC_CODES).to_a
    else
      CustomField.registration.to_a
    end
  end

  def yml_baskets_ideas(exported_ideas)
    BasketsIdea.where(idea: exported_ideas).map do |b|
      if lookup_ref(b.idea_id, :idea)
        {
          'basket_ref' => lookup_ref(b.basket_id, :basket),
          'idea_ref' => lookup_ref(b.idea_id, :idea),
          'votes' => b.votes
        }
      end.compact
    end
  end

  def yml_idea_images(exported_ideas, shift_timestamps: 0)
    IdeaImage.where(idea: exported_ideas).map do |i|
      {
        'idea_ref' => lookup_ref(i.idea_id, :idea),
        'remote_image_url' => i.image_url,
        'ordering' => i.ordering,
        'created_at' => shift_timestamp(i.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(i.updated_at, shift_timestamps)&.iso8601
      }
    end
  end

  def yml_ideas_phases(exported_ideas, shift_timestamps: 0)
    IdeasPhase.where(idea: exported_ideas).map do |i|
      {
        'idea_ref' => lookup_ref(i.idea_id, :idea),
        'phase_ref' => lookup_ref(i.phase_id, :phase),
        'baskets_count' => i.baskets_count,
        'votes_count' => i.votes_count,
        'created_at' => shift_timestamp(i.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(i.updated_at, shift_timestamps)&.iso8601
      }
    end
  end

  def yml_comments(exported_ideas, shift_timestamps: 0)
    Comment.where(idea: exported_ideas).order(parent_id: :desc).map do |c|
      yml_comment = {
        'author_ref' => lookup_ref(c.author_id, :user),
        'author_hash' => c.author_hash,
        'anonymous' => c.anonymous,
        'idea_ref' => lookup_ref(c.idea_id, :idea),
        'body_multiloc' => c.body_multiloc,
        'created_at' => shift_timestamp(c.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(c.updated_at, shift_timestamps)&.iso8601,
        'publication_status' => c.publication_status,
        'body_updated_at' => shift_timestamp(c.body_updated_at, shift_timestamps)&.iso8601
      }
      yml_comment['parent_ref'] = lookup_ref(c.parent_id, :comment) if c.parent_id
      store_ref yml_comment, c.id, :comment
      yml_comment
    end
  end

  def yml_official_feedback(exported_ideas, shift_timestamps: 0)
    OfficialFeedback.where(idea: exported_ideas).map do |o|
      yml_official_feedback = {
        'idea_ref' => lookup_ref(o.idea_id, :idea),
        'user_ref' => lookup_ref(o.user_id, :user),
        'body_multiloc' => o.body_multiloc,
        'author_multiloc' => o.author_multiloc,
        'created_at' => shift_timestamp(o.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(o.updated_at, shift_timestamps)&.iso8601
      }
      store_ref yml_official_feedback, o.id, :official_feedback
      yml_official_feedback
    end
  end

  def yml_cosponsorships(exported_ideas, shift_timestamps: 0)
    Cosponsorship.where(idea: exported_ideas).map do |c|
      {
        'idea_ref' => lookup_ref(c.idea_id, :idea),
        'user_ref' => lookup_ref(c.user_id, :user),
        'status' => c.status,
        'created_at' => shift_timestamp(c.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(c.updated_at, shift_timestamps)&.iso8601
      }
    end
  end

  def yml_reactions(exported_ideas, shift_timestamps: 0)
    idea_ids = exported_ideas.pluck(:id)
    comment_ids = Comment.where(idea_id: idea_ids)
    Reaction.where.not(user_id: nil).where(reactable_id: idea_ids + comment_ids).map do |v|
      yml_reaction = {
        'reactable_ref' => lookup_ref(v.reactable_id, %i[idea comment]),
        'user_ref' => lookup_ref(v.user_id, :user),
        'mode' => v.mode,
        'created_at' => shift_timestamp(v.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(v.updated_at, shift_timestamps)&.iso8601
      }
      store_ref yml_reaction, v.id, :reaction
      yml_reaction
    end
  end

  def yml_followers(exported_ideas, shift_timestamps: 0)
    followers = Follower.where(followable: @project, user_id: @user_ids)
      .or(Follower.where(followable: exported_ideas, user_id: @user_ids))

    followers.map do |follower|
      {
        'followable_ref' => lookup_ref(follower.followable_id, %i[project idea]),
        'user_ref' => lookup_ref(follower.user_id, :user),
        'created_at' => shift_timestamp(follower.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(follower.updated_at, shift_timestamps)&.iso8601
      }
    end
  end

  def yml_volunteers(shift_timestamps: 0)
    Volunteering::Volunteer.where(cause: Volunteering::Cause.where(phase: Phase.where(project: @project))).map do |volunteer|
      {
        'cause_ref' => lookup_ref(volunteer.cause_id, :volunteering_cause),
        'user_ref' => lookup_ref(volunteer.user_id, :user),
        'created_at' => shift_timestamp(volunteer.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(volunteer.updated_at, shift_timestamps)&.iso8601
      }
    end
  end

  def yml_attendances(shift_timestamps: 0)
    @project.events.flat_map(&:attendances).map do |attendance|
      {
        'event_ref' => lookup_ref(attendance.event_id, :event),
        'attendee_ref' => lookup_ref(attendance.attendee_id, :user),
        'created_at' => shift_timestamp(attendance.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(attendance.updated_at, shift_timestamps)&.iso8601
      }
    end
  end

  # The Files engine records reachable from the project. A file belongs to at most one
  # project (Files::FilesProject), and any file attached to a project resource must belong
  # to that project, so the project's files are exactly those joined via files_projects.
  def yml_files(shift_timestamps: 0)
    files = @project.files.to_a
    # In the same order as the file records, so #import can pair each source file with its copy.
    @template['source_file_ids'] = files.map(&:id)

    files.map do |file|
      yml_file = {
        'uploader_ref' => lookup_ref(file.uploader_id, :user),
        'name' => file.name,
        'size' => file.size,
        'mime_type' => file.mime_type,
        'category' => file.category,
        'ai_processing_allowed' => file.ai_processing_allowed,
        'description_multiloc' => file.description_multiloc,
        'remote_content_url' => file.content_url,
        'created_at' => shift_timestamp(file.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(file.updated_at, shift_timestamps)&.iso8601
      }
      store_ref yml_file, file.id, :file
      yml_file
    end
  end

  def yml_files_projects(shift_timestamps: 0)
    @project.files_projects.map do |fp|
      {
        'file_ref' => lookup_ref(fp.file_id, :file),
        'project_ref' => lookup_ref(fp.project_id, :project),
        'created_at' => shift_timestamp(fp.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(fp.updated_at, shift_timestamps)&.iso8601
      }
    end
  end

  def yml_file_attachments(shift_timestamps: 0)
    Files::FileAttachment.where(file: @project.files).filter_map do |attachment|
      # Skip attachments whose attachable isn't in the exported set (e.g. an Analysis, or
      # an event/idea excluded from this copy) — its ref wouldn't resolve.
      attachable_ref = lookup_ref(attachment.attachable_id, %i[project phase event idea content_builder_layout])
      next unless attachable_ref

      {
        'file_ref' => lookup_ref(attachment.file_id, :file),
        'attachable_ref' => attachable_ref,
        'position' => attachment.position,
        'created_at' => shift_timestamp(attachment.created_at, shift_timestamps)&.iso8601,
        'updated_at' => shift_timestamp(attachment.updated_at, shift_timestamps)&.iso8601
      }
    end
  end

  def shift_timestamp(value, shift_timestamps, leave_blank: @local_copy)
    return if leave_blank

    value && (value + shift_timestamps.days)
  end

  def map_codes(craftjs_json, layout_images_mapping, layout_service = ContentBuilder::LayoutImageService.new)
    layout_service.image_elements(craftjs_json).each do |props|
      new_image_code = ContentBuilder::LayoutImage.generate_code
      layout_images_mapping[props['dataCode']] = new_image_code
      props['dataCode'] = new_image_code
    end
    craftjs_json
  end

  def project_map_configs
    CustomMaps::MapConfig.where(mappable: @project)
      .or(
        CustomMaps::MapConfig.where(
          mappable: CustomField.where(resource: CustomForm.where(participation_context: [@project, *@project.phases]))
        )
      )
  end

  # Layouts are restored before files, so their FileAttachment widgets still hold the
  # source files' IDs. Templates exported before +source_file_ids+ existed are left as is.
  def remap_layout_file_ids!(template, created_objects_ids)
    source_file_ids = template['source_file_ids']
    return if source_file_ids.blank?

    copied_file_ids = created_objects_ids['Files::File']
    if source_file_ids.size != copied_file_ids.size
      # Source files are paired with their copies by position, so different counts mean the
      # pairing can't be trusted. The copy goes ahead with the source files' IDs left in place.
      ErrorReporter.report_msg(
        'Project copy: file widgets not remapped, file counts differ',
        extra: { source_file_count: source_file_ids.size, copied_file_count: copied_file_ids.size }
      )
      return
    end

    file_id_mapping = source_file_ids.zip(copied_file_ids).to_h
    ContentBuilder::Layout.where(id: created_objects_ids['ContentBuilder::Layout']).find_each do |layout|
      layout.remap_file_ids!(file_id_mapping)
    end
  end

  def fix_project_slugs_in_template!(template)
    projects = template.dig('models', 'project')
    projects.each do |project|
      project['slug'] = SlugService.new.generate_slug(Project.new, project['slug'])
    end
  end
end
