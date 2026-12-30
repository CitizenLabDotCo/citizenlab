# frozen_string_literal: true

class ProjectCopyService < TemplateService # rubocop:disable Metrics/ClassLength
  class UnsupportedTemplateError < StandardError; end

  def import(template, folder: nil, local_copy: false)
    refuse_unsupported_template!(template, local_copy: local_copy)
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

  # A template can come from another platform, so an import only takes what an export of
  # this release writes: the models and attributes of ProjectCopyService::Schema, in
  # records that name the record of the template they belong to. Names that an earlier
  # release wrote are refused too.
  #
  # The template is not changed. A reference to a record is that record itself, so a
  # copy of a record would no longer be the one that others refer to.
  def refuse_unsupported_template!(template, local_copy: false)
    unsupported = unsupported_template_parts(template, local_copy: local_copy)
    return if unsupported.empty?

    raise UnsupportedTemplateError, "#{unsupported.size} unsupported, starting with #{unsupported.first(5).join(', ')}"
  end

  private

  def unsupported_template_parts(template, local_copy:)
    return ['template'] unless template.is_a?(Hash)

    parts = (template.keys - %w[models source_file_ids]).map { |key| key.to_s.truncate(40) }
    source_file_ids = template['source_file_ids']
    parts << 'source_file_ids' unless source_file_ids.nil? || (source_file_ids.is_a?(Array) && source_file_ids.all?(String))
    models = template['models']
    return parts << 'models' unless models.is_a?(Hash)

    parts << 'project' unless models['project'].is_a?(Array) && models['project'].one?
    parts.concat(models.flat_map { |model_name, records| unsupported_model_parts(model_name, records) })
    return parts.uniq if parts.any?

    parts = records_outside_the_project(models)
    parts += attributes_of_one_platform(models['project'].first) unless local_copy
    parts
  end

  # A space and an internal role belong to one platform, so a copy from another platform
  # holds neither.
  def attributes_of_one_platform(project)
    %w[space_id internal_role].reject { |name| project[name].nil? }.map { |name| "models.project.#{name}" }
  end

  # Records that the listed attributes allow, but that would end up outside the copied
  # project. Only called for models that hold lists of records with listed attributes.
  def records_outside_the_project(models)
    project_files = Set.new.compare_by_identity.merge(models.fetch('files/files_project', []).pluck('file_ref'))
    parts = models.fetch('files/file', []).reject { |file| project_files.include?(file) }.map { 'models.files/file' }

    form_fields, other_fields = models.fetch('custom_field', []).partition { |field| field['resource_type'] == 'CustomForm' }
    forms = Set.new.compare_by_identity.merge(models.fetch('custom_form', []))
    parts.concat(form_fields.reject { |field| forms.include?(field['resource_ref']) }.map { 'models.custom_field.resource_ref' })

    # A registration field stands for the field of the platform it is imported on. Only
    # answers may point to it, or the import would change that platform's own field.
    registration_fields = Set.new.compare_by_identity.merge(other_fields)
    models.except('custom_field_answer').each do |model_name, records|
      records.each do |record|
        parts << "models.#{model_name}" if record.each_value.any? { |value| registration_fields.include?(value) }
      end
    end
    parts.uniq
  end

  def unsupported_model_parts(model_name, records)
    attributes = Schema::ATTRIBUTES[model_name]
    return ["models.#{model_name.to_s.truncate(40)}"] unless attributes && records.is_a?(Array)

    records.flat_map { |record| unsupported_attributes(record, attributes, "models.#{model_name}") }
  end

  def unsupported_attributes(record, attributes, path)
    return [path] unless record.is_a?(Hash)

    required = attributes.select { |_name, kind| kind.is_a?(Hash) && kind[:required] }.keys
    missing = required.reject { |name| record[name].is_a?(Hash) }.map { |name| "#{path}.#{name}" }
    missing + record.flat_map do |name, value|
      kind = attributes[name]
      next ["#{path}.#{name.to_s.truncate(40)}"] if kind.nil?

      case kind
      in { record: nested } then unsupported_attributes(value, nested, "#{path}.#{name}")
      in { records: nested }
        next ["#{path}.#{name}"] unless value.is_a?(Array)

        value.flat_map { |child| unsupported_attributes(child, nested, "#{path}.#{name}") }
      else []
      end
    end
  end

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
      yml_layout = yml_record('content_builder/layout', layout, shift_timestamps, custom: {
        'craftjs_json' => map_codes(layout.craftjs_json, layout_images_mapping)
      })
      store_ref yml_layout, layout.id, :content_builder_layout
      yml_layout
    end

    [layouts, layout_images_mapping]
  end

  def yml_content_builder_layout_images(layout_images_mapping, shift_timestamps: 0)
    source_image_codes = layout_images_mapping.keys.map(&:to_s)

    ContentBuilder::LayoutImage.where(code: source_image_codes).map do |image|
      yml_layout_image = yml_record('content_builder/layout_image', image, shift_timestamps, custom: {
        'code' => layout_images_mapping[image.code]
      })
      store_ref yml_layout_image, image.id, :content_builder_layout_image
      yml_layout_image
    end
  end

  def yml_custom_forms(shift_timestamps: 0)
    ([@project.custom_form] + @project.phases.map(&:custom_form)).compact.map do |cf|
      yml_custom_form = yml_record('custom_form', cf, shift_timestamps)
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
      yml_custom_field = yml_record('custom_field', field, shift_timestamps)
      store_ref yml_custom_field, field.id, :custom_field
      yml_custom_field
    end
  end

  def yml_custom_field_options(shift_timestamps: 0)
    custom_form_ids = ([@project.custom_form_id] + @project.phases.map(&:custom_form_id)).compact
    CustomFieldOption.where(custom_field: CustomField.where(resource: custom_form_ids)).map do |c|
      yml_custom_field_option = yml_record('custom_field_option', c, shift_timestamps)
      store_ref yml_custom_field_option, c.id, :custom_field_option
      yml_custom_field_option
    end
  end

  def yml_custom_field_option_images(shift_timestamps: 0)
    custom_form_ids = ([@project.custom_form_id] + @project.phases.map(&:custom_form_id)).compact
    CustomFieldOption.where(custom_field: CustomField.where(resource: custom_form_ids))
      .flat_map(&:image).compact.map do |image|
      yml_record('custom_field_option_image', image, shift_timestamps)
    end
  end

  def yml_custom_field_statements(shift_timestamps: 0)
    custom_form_ids = ([@project.custom_form_id] + @project.phases.map(&:custom_form_id)).compact
    CustomFieldMatrixStatement.where(custom_field: CustomField.where(resource: custom_form_ids)).map do |statement|
      yml_statement = yml_record('custom_field_matrix_statement', statement, shift_timestamps)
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
      yml_jump = yml_record('form_logic_jump', jump, shift_timestamps)
      store_ref yml_jump, jump.id, :form_logic_jump
      yml_jump
    end
  end

  def yml_form_logic_next_pages(shift_timestamps: 0)
    FormLogicNextPage.where(form_id: copied_custom_form_ids).map do |next_page|
      yml_record('form_logic_next_page', next_page, shift_timestamps)
    end
  end

  def yml_form_logic_field_rules(shift_timestamps: 0)
    FormLogicFieldRule.where(form_id: copied_custom_form_ids).map do |rule|
      yml_rule = yml_record('form_logic_field_rule', rule, shift_timestamps)
      store_ref yml_rule, rule.id, :form_logic_field_rule
      yml_rule
    end
  end

  def yml_form_logic_conditions(shift_timestamps: 0)
    copied_logic_conditions.map do |condition|
      yml_condition = yml_record('form_logic_condition', condition, shift_timestamps)
      store_ref yml_condition, condition.id, :form_logic_condition
      yml_condition
    end
  end

  def yml_form_logic_condition_options(shift_timestamps: 0)
    FormLogicConditionOption.where(condition: copied_logic_conditions).map do |link|
      yml_record('form_logic_condition_option', link, shift_timestamps)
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
    yml_project = yml_record('project', @project, shift_timestamps, custom: {
      'title_multiloc' => new_title_multiloc || @project.title_multiloc,
      'admin_publication_attributes' => { 'publication_status' => new_publication_status || @project.admin_publication.publication_status },
      # Set as given: nil puts the copy at the root, outside any space.
      'space_id' => space_id,
      **(new_slug.present? ? { 'slug' => new_slug } : {})
    })
    store_ref yml_project, @project.id, :project
    [yml_project]
  end

  # Exports the project's card image, if its file is still there.
  def yml_project_images(shift_timestamps: 0)
    @project.project_images.filter_map do |p|
      image_url = exportable_image_url(p.image)
      # avoid creating an empty project_image record if the image is missing (e.g. deleted from S3)
      next if image_url.blank?

      yml_record('project_image', p, shift_timestamps, custom: {
        'remote_image_url' => image_url
      })
    end
  end

  def yml_phases(shift_timestamps: 0, timeline_start_at: nil)
    if timeline_start_at && @project.phases.first
      kickoff_date = @project.phases.first.start_at.to_date
      timeline_start_date = timeline_start_at.in_time_zone.to_date
      shift_timestamps = (timeline_start_date - kickoff_date)
    end

    @project.phases.map do |phase|
      groups = [phase.participation_method.to_sym]
      groups << :survey_form if phase.pmethod.supports_survey_form?
      yml_phase = yml_record('phase', phase, shift_timestamps, groups: groups, custom: {
        'start_at' => shift_timestamp(phase.start_at, shift_timestamps, leave_blank: false)&.iso8601,
        'end_at' => shift_timestamp(phase.end_at, shift_timestamps, leave_blank: false)&.iso8601,
        'baskets_count' => @local_copy || !@include_ideas ? 0 : phase.baskets_count,
        'votes_count' => @local_copy || !@include_ideas ? 0 : phase.votes_count
      })
      store_ref yml_phase, phase.id, :phase
      yml_phase
    end
  end

  def yml_poll_questions(shift_timestamps: 0)
    Polls::Question.where(phase: Phase.where(project: @project)).map do |q|
      yml_question = yml_record('polls/question', q, shift_timestamps)
      store_ref yml_question, q.id, :poll_question
      yml_question
    end
  end

  def yml_poll_options(shift_timestamps: 0)
    Polls::Option.left_outer_joins(:question).where(polls_questions: { phase: Phase.where(project: @project) }).map do |o|
      yml_option = yml_record('polls/option', o, shift_timestamps)
      store_ref yml_option, o.id, :poll_option
      yml_option
    end
  end

  def yml_volunteering_causes(shift_timestamps: 0)
    Volunteering::Cause.where(phase: Phase.where(project: @project)).map do |c|
      yml_cause = yml_record('volunteering/cause', c, shift_timestamps)
      store_ref yml_cause, c.id, :volunteering_cause
      yml_cause
    end
  end

  def yml_maps_map_configs(shift_timestamps: 0)
    @project_map_configs.map do |map_config|
      yml_map_config = yml_record('custom_maps/map_config', map_config, shift_timestamps, custom: {
        'zoom_level' => map_config.zoom_level&.to_f
      })
      store_ref yml_map_config, map_config.id, :maps_map_config
      yml_map_config
    end
  end

  def yml_maps_layers(shift_timestamps: 0)
    layers = @project_map_configs.map(&:layers).flatten

    layers.map do |layer|
      yml_record('custom_maps/layer', layer, shift_timestamps)
    end
  end

  def yml_input_topics(shift_timestamps: 0)
    @project.input_topics.order(:lft).map do |topic|
      yml_topic = yml_record('input_topic', topic, shift_timestamps)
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
    custom = {
      'block_start_at' => user.block_start_at&.iso8601,
      'block_end_at' => user.block_end_at&.iso8601
    }
    custom['password'] = SecureRandom.urlsafe_base64(32) unless user.password_digest
    yml_record('user', user, shift_timestamps, custom: custom)
  end

  def yml_baskets(shift_timestamps: 0)
    phase_ids = @project.phases.ids
    Basket.where(phase_id: phase_ids).map do |b|
      yml_basket = yml_record('basket', b, shift_timestamps)
      store_ref yml_basket, b.id, :basket
      yml_basket
    end
  end

  def yml_events(shift_timestamps: 0)
    @project.events.map do |event|
      yml_event = yml_record('event', event, shift_timestamps)
      store_ref yml_event, event.id, :event
      yml_event
    end
  end

  def yml_event_images(shift_timestamps: 0)
    @project.events.flat_map(&:event_images).map do |image|
      yml_record('event_image', image, shift_timestamps)
    end
  end

  def yml_permissions(shift_timestamps: 0)
    permission_scope_ids = [@project.id] + @project.phases.ids
    Permission.where(permission_scope_id: permission_scope_ids).map do |p|
      yml_permission = yml_record('permission', p, shift_timestamps)
      store_ref yml_permission, p.id, :permission
      yml_permission
    end
  end

  def yml_ideas(exported_ideas, shift_timestamps: 0)
    exported_ideas.map do |idea|
      yml_idea = yml_record('idea', idea, shift_timestamps)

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

      yml_answer = yml_record('custom_field_answer', answer, shift_timestamps)
      yml_answer if yml_answer['custom_field_ref'] && yml_answer['answerable_ref']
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

  # An idea that was moved from another project can still be in a basket or a phase of
  # that project. Those are not exported, so neither is the link to them.
  def yml_baskets_ideas(exported_ideas)
    BasketsIdea.where(idea: exported_ideas).filter_map do |b|
      yml_record('baskets_idea', b, 0).compact if lookup_ref(b.basket_id, :basket)
    end
  end

  def yml_idea_images(exported_ideas, shift_timestamps: 0)
    IdeaImage.where(idea: exported_ideas).map do |i|
      yml_record('idea_image', i, shift_timestamps)
    end
  end

  def yml_ideas_phases(exported_ideas, shift_timestamps: 0)
    IdeasPhase.where(idea: exported_ideas).filter_map do |i|
      yml_record('ideas_phase', i, shift_timestamps) if lookup_ref(i.phase_id, :phase)
    end
  end

  def yml_comments(exported_ideas, shift_timestamps: 0)
    Comment.where(idea: exported_ideas).order(parent_id: :desc).map do |c|
      yml_comment = yml_record('comment', c, shift_timestamps)
      store_ref yml_comment, c.id, :comment
      yml_comment
    end
  end

  def yml_official_feedback(exported_ideas, shift_timestamps: 0)
    OfficialFeedback.where(idea: exported_ideas).map do |o|
      yml_official_feedback = yml_record('official_feedback', o, shift_timestamps)
      store_ref yml_official_feedback, o.id, :official_feedback
      yml_official_feedback
    end
  end

  def yml_cosponsorships(exported_ideas, shift_timestamps: 0)
    Cosponsorship.where(idea: exported_ideas).map do |c|
      yml_record('cosponsorship', c, shift_timestamps)
    end
  end

  def yml_reactions(exported_ideas, shift_timestamps: 0)
    idea_ids = exported_ideas.pluck(:id)
    comment_ids = Comment.where(idea_id: idea_ids)
    Reaction.where.not(user_id: nil).where(reactable_id: idea_ids + comment_ids).map do |v|
      yml_reaction = yml_record('reaction', v, shift_timestamps)
      store_ref yml_reaction, v.id, :reaction
      yml_reaction
    end
  end

  def yml_followers(exported_ideas, shift_timestamps: 0)
    followers = Follower.where(followable: @project, user_id: @user_ids)
      .or(Follower.where(followable: exported_ideas, user_id: @user_ids))

    followers.map do |follower|
      yml_record('follower', follower, shift_timestamps)
    end
  end

  def yml_volunteers(shift_timestamps: 0)
    Volunteering::Volunteer.where(cause: Volunteering::Cause.where(phase: Phase.where(project: @project))).map do |volunteer|
      yml_record('volunteering/volunteer', volunteer, shift_timestamps)
    end
  end

  def yml_attendances(shift_timestamps: 0)
    @project.events.flat_map(&:attendances).map do |attendance|
      yml_record('events/attendance', attendance, shift_timestamps)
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
      yml_file = yml_record('files/file', file, shift_timestamps)
      store_ref yml_file, file.id, :file
      yml_file
    end
  end

  def yml_files_projects(shift_timestamps: 0)
    @project.files_projects.map do |fp|
      yml_record('files/files_project', fp, shift_timestamps)
    end
  end

  def yml_file_attachments(shift_timestamps: 0)
    Files::FileAttachment.where(file: @project.files).filter_map do |attachment|
      # Skip attachments whose attachable isn't in the exported set (e.g. an Analysis, or
      # an event/idea excluded from this copy) — its ref wouldn't resolve.
      yml_attachment = yml_record('files/file_attachment', attachment, shift_timestamps)
      yml_attachment if yml_attachment['attachable_ref']
    end
  end

  # Builds the template attributes of a record as ProjectCopyService::Schema lists them.
  # `custom` holds the values that the schema leaves to the caller, and `groups` the
  # groups of attributes that apply to this record.
  def yml_record(model_name, record, shift_timestamps, custom: {}, groups: [])
    yml_attributes(Schema::ATTRIBUTES.fetch(model_name), record, shift_timestamps, custom: custom, groups: groups)
  end

  def yml_attributes(attributes, record, shift_timestamps, custom: {}, groups: [])
    unlisted = custom.keys - attributes.select { |_name, kind| Schema.supplied?(kind) }.keys
    raise ArgumentError, "Not listed as supplied by the export: #{unlisted.join(', ')}" if unlisted.any?

    attributes.each_with_object({}) do |(name, kind), yml|
      case kind
      in :column then yml[name] = record.public_send(name)
      in :timestamp then yml[name] = shift_timestamp(record.public_send(name), shift_timestamps)&.iso8601
      in :unshifted_timestamp then yml[name] = record.public_send(name).to_s
      in :upload then yml[name] = record.public_send(name.delete_prefix('remote_'))
      in :custom | { record: _ } then yml[name] = custom.fetch(name)
      in :optional then yml[name] = custom[name] if custom.key?(name)
      in { group: } then yml[name] = record.public_send(name) if groups.include?(group)
      in { ref: }
        id = record.public_send(:"#{name.delete_suffix('_ref')}_id")
        yml[name] = lookup_ref(id, ref) unless id.nil? && kind[:optional]
      in { records: nested }
        children = record.public_send(name.delete_suffix('_attributes'))
        yml[name] = children.map { |child| yml_attributes(nested, child, shift_timestamps) }
      end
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
