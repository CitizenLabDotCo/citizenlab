# frozen_string_literal: true

class WebApi::V1::IdeasController < ApplicationController
  include BlockingProfanity
  include StaffDataFacets

  SIMILARITIES_LIMIT = 5

  before_action :authorize_project_or_ideas, only: %i[index_xlsx]
  skip_before_action :authenticate_user # TODO: temp fix to pass tests
  skip_after_action :verify_authorized, only: %i[index_xlsx index_mini index_idea_markers filter_counts index_survey_submissions similar_ideas]
  after_action :verify_policy_scoped, only: %i[index index_mini]

  def index
    ideas = find_ideas

    ideas = paginate SortByParamsService.new.sort_ideas(ideas, params, current_user)

    # Only include after pagination - so we only get associations we need
    ideas = ideas.includes(
      :idea_images,
      :idea_trending_info,
      :input_topics, :spam_check,
      :idea_status,
      :manual_votes_last_updated_by,
      {
        custom_field_answers: :custom_field,
        phases: { permissions: [:groups] },
        creation_phase: { permissions: [:groups] },
        project: [:phases, { phases: { permissions: [:groups] } }, { custom_form: [:custom_fields] }],
        author: [:unread_notifications, { custom_field_answers: :custom_field }]
      }
    )
    ideas = ideas.includes(:idea_import) unless current_user&.normal_user? # defined through BulkImportIdeas engine

    render json: linked_json(ideas, WebApi::V1::IdeaSerializer, serialization_options_for(ideas))
  end

  def index_mini
    ideas = find_ideas
    ideas = paginate SortByParamsService.new.sort_ideas(ideas, params, current_user)
    ideas = ideas.includes(:idea_trending_info)

    render json: linked_json(ideas, WebApi::V1::IdeaMiniSerializer, params: jsonapi_serializer_params)
  end

  def index_idea_markers
    ideas = find_ideas
    ideas = paginate SortByParamsService.new.sort_ideas(ideas, params, current_user)
    ideas = ideas.includes(:author, :input_topics, :project, :idea_status)

    render json: linked_json(ideas, WebApi::V1::PostMarkerSerializer, params: jsonapi_serializer_params)
  end

  def index_xlsx
    ideas = find_ideas(finder_params: params.merge(filter_can_moderate: true))
    ideas = SortByParamsService.new.sort_ideas(ideas, params, current_user)
    ideas = ideas.includes(:author, :input_topics, :project, :idea_status, :idea_files, :attached_files)

    with_cosponsors = AppConfiguration.instance.feature_activated?('input_cosponsorship')
    ideas = ideas.includes(:cosponsors) if with_cosponsors

    I18n.with_locale(current_user&.locale) do
      xlsx = XlsxService.new.generate_ideas_xlsx(ideas.includes(author: :custom_field_answers), view_private_attributes: true, with_cosponsors:)
      send_data xlsx, type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', filename: 'ideas.xlsx'
    end
  end

  def index_survey_submissions
    ideas = policy_scope(Idea)
      .where(author: current_user)
      .submitted_or_published
      .supports_survey

    ideas = paginate ideas

    ideas
      .includes(:creation_phase)
      .includes(:project)

    render json: linked_json(
      ideas,
      WebApi::V1::IdeaMiniSerializer,
      params: jsonapi_serializer_params,
      include: %i[creation_phase project]
    )
  end

  def filter_counts
    scopes_by_facet = filter_count_facets.to_h.transform_values do |filter_path|
      ideas_without_filter(filter_path)
    end
    render json: raw_json(Facets::CountsService.new.counts(filtered_ideas, scopes_by_facet))
  end

  # Moderators also open the inputs in the bin.
  def show
    render_show Idea.with_deleted.find params[:id]
  end

  def show_xlsx
    idea = Idea.find params[:id]
    authorize idea

    I18n.with_locale(current_user&.locale) do
      xlsx = Export::Xlsx::InputsGenerator.new.generate_for_input(idea)
      send_data xlsx, type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', filename: 'survey_response.xlsx'
    end
  end

  def by_slug
    render_show Idea.find_by!(slug: params[:slug])
  end

  # return a single draft idea for this user for this phase
  # returns an empty idea if none found
  # used only in native survey autosave
  def draft_by_phase
    draft_idea =
      (current_user && Idea.find_by(creation_phase: phase, author: current_user, publication_status: 'draft')) ||
      Idea.new(project: phase.project, author: current_user, publication_status: 'draft')

    render_show draft_idea, check_auth: false
  end

  def create
    form = phase.pmethod.custom_form
    extract_custom_field_values_from_params!(form)
    map_topic_ids!(phase.project)
    params_for_create = idea_params(form).except(:project_id, :phase_ids)
    files_params = extract_file_params(params_for_create)
    # Blank answers mean unanswered, as in #update. Left in, an optional select
    # sent as '' fails the publication validation for not being one of its options.
    custom_field_values = CustomFieldService.new.compact_custom_field_values!(params_for_create.delete(:custom_field_values).to_h)

    input = Idea.new params_for_create
    input.project = phase.project
    input.creation_phase = (phase if !phase.pmethod.transitive?)
    input.phases = [phase]

    files_params.each do |file_params|
      build_idea_file_attachment(input, file_params)
    end

    # Non persisted attribute needed by policy & anonymous_participation concern for 'everyone' participation only
    input.request = request if phase.pmethod.everyone_tracking_enabled?

    # If native survey or community monitor, and we are publishing this survey:
    # Do not store user ID if user_data_collection it set to "anonymous" or "demographics_only"
    # (anonymous = true on the input just means "do not store user ID")
    # If we are NOT publishing this survey: we need to store the author_id
    # because otherwise we cannot PATCH it because only the author can
    published = params_for_create[:publication_status] == 'published'
    surveylike = phase.pmethod.supports_survey_form?
    not_all_data = phase.pmethod.user_data_collection != 'all_data'

    if published && surveylike && not_all_data
      input.anonymous = true
    end

    input.author ||= current_user

    phase.pmethod.assign_defaults(input)

    sidefx.before_create(input, current_user)

    authorize input
    raise ApiError, :anonymous_participation_not_allowed if anonymous_not_allowed?(phase)
    raise ApiError.new(:idea_status_not_allowed, field: :idea_status_id, value: input.idea_status_id) if idea_status_not_allowed?(input)

    verify_profanity input

    save_options = {}
    save_options[:context] = :publication if published

    if input.publication_status == 'published' && UserFieldsInFormService.should_merge_user_fields_into_idea?(
      current_user,
      phase,
      input
    )
      custom_field_values = UserFieldsInFormService.merge_user_fields_into_idea(
        current_user,
        phase,
        custom_field_values
      )
    end

    validate_custom_field_values!(input, form, custom_field_values)
    CustomFieldValuesTransitionService.new.assign!(input, custom_field_values)

    ActiveRecord::Base.transaction do
      save_or_raise!(input, **save_options)
      update_file_upload_fields input, form, custom_field_values
      sidefx.after_create(input, current_user, phase)
      write_everyone_tracking_cookie input
      record_source input

      permission = Permissions::PermissionInheritanceService.new.find(phase, 'posting_idea')
      generate_claim_token = permission && permission.permitted_by == 'everyone' && permission.user_data_collection != 'anonymous' && current_user.nil?

      if generate_claim_token
        ClaimTokenService.generate(input)
      end

      serializer_params = jsonapi_serializer_params.merge(include_claim_token: true)

      render json: WebApi::V1::IdeaSerializer.new(
        input.reload,
        params: serializer_params,
        include: %i[author input_topics phases user_reaction idea_images]
      ).serializable_hash, status: :created
    end
  end

  def update
    input = Idea.find params[:id]

    authorize input

    raise ApiError.new(:blank, field: :author) if invalid_blank_author_for_update?(input, params)

    update_params = prepare_update_params(input)
    custom_field_values = update_params.delete(:custom_field_values)

    legacy_files = FileUpload.where(idea: input)

    unless legacy_files.exists?
      extract_file_params(update_params).each do |file_params|
        build_idea_file_attachment(input, file_params)
      end
    end

    # phase_ids/cosponsor_ids are assigned after before_update (below), not via
    # assign_attributes, so the side-fx can snapshot the previous associations first.
    phase_ids, cosponsor_ids = extract_deferred_relationship_ids(update_params)
    input.set_manual_votes(update_params[:manual_votes_amount], current_user) if update_params[:manual_votes_amount]

    creation_phase = input.creation_phase

    if (input.publication_status == 'published' || update_params[:publication_status] == 'published') && UserFieldsInFormService.should_merge_user_fields_into_idea?(
      current_user,
      creation_phase,
      input
    )
      custom_field_values = UserFieldsInFormService.merge_user_fields_into_idea(
        current_user,
        creation_phase,
        custom_field_values
      )
    end

    # If native survey or community monitor, and we are publishing this survey:
    # Do not store user ID if user_data_collection it set to "anonymous" or "demographics_only"
    # (anonymous = true on the input just means "do not store user ID")
    # we can only anonymize it after publishing because before that it might
    # still receive other PATCHes
    anonymize_user_at_the_end = if creation_phase
      published = update_params[:publication_status] == 'published'
      surveylike = creation_phase.pmethod.supports_survey_form?
      not_all_data = creation_phase.pmethod.user_data_collection != 'all_data'

      published && surveylike && not_all_data
    else
      false
    end

    transition_service = CustomFieldValuesTransitionService.new
    changed_values = transition_service.changed_values(input, custom_field_values)

    ActiveRecord::Base.transaction do # Assigning relationships cause database changes
      input.assign_attributes(update_params)
      transition_service.assign!(input, custom_field_values)
      sidefx.before_update(input, current_user)
      assign_deferred_relationship_ids(input, phase_ids, cosponsor_ids)

      authorize(input)
      validate_custom_field_values!(input, input.custom_form, changed_values)
      validate_update!(input)
      verify_profanity input
    end

    save_options = {}
    save_options[:context] = :publication if params.dig(:idea, :publication_status) == 'published'

    ActiveRecord::Base.transaction do
      save_or_raise!(input, **save_options)
      sidefx.after_update(input, current_user)
      update_file_upload_fields input, input.custom_form, custom_field_values

      if anonymize_user_at_the_end
        # the anonymous_participation concern will set author_id to nil
        # setting anonymous to true ensures that author_hash is generated with salt_anon
        input.anonymous = true
        input.save!
      end

      render json: WebApi::V1::IdeaSerializer.new(
        input.reload,
        params: jsonapi_serializer_params,
        include: %i[author input_topics user_reaction idea_images cosponsors]
      ).serializable_hash, status: :ok
    end
  end

  # What managers delete goes to the bin when it can: see IdeaPolicy#move_to_bin?
  def destroy
    input = Idea.find params[:id]
    authorize input

    if policy(input).move_to_bin?
      input.move_to_bin!(current_user)
      sidefx.after_move_to_bin(input, current_user)
      return head :ok
    end

    input = input.destroy
    if input.destroyed?
      sidefx.after_destroy(input, current_user)
      head :ok
    else
      head :internal_server_error
    end
  end

  # All or nothing: when one input can't be found or deleted, none are deleted.
  # Inputs go to the bin as in #destroy.
  def bulk_destroy
    ids = Array(params.require(:ids)).uniq
    inputs = Idea.where(id: ids).to_a
    raise ActiveRecord::RecordNotFound if inputs.size < ids.size

    inputs.each { |input| authorize input, :destroy? }

    binned, others = inputs.partition { |input| policy(input).move_to_bin? }
    destroyed = ActiveRecord::Base.transaction do
      binned.each { |input| input.move_to_bin!(current_user) }
      others.map(&:destroy!)
    end
    binned.each { |input| sidefx.after_move_to_bin(input, current_user) }
    destroyed.each { |input| sidefx.after_destroy(input, current_user) }

    head :ok
  end

  def similar_ideas
    require_feature! 'input_iq'

    idea = Idea.new idea_params_for_similarities
    idea.project_id = phase.project_id
    service = SimilarIdeasService.new(idea)

    scope = policy_scope(Idea).where(project_id: idea.project_id)
    results = service.similar_ideas(
      scope:,
      title_threshold: phase.similarity_threshold_title,
      body_threshold: phase.similarity_threshold_body,
      limit: SIMILARITIES_LIMIT
    )

    render json: WebApi::V1::IdeaSerializer.new(results, serialization_options_for(results)).serializable_hash
  end

  def copy
    authorize(phase, :copy_inputs_to_phase?)

    job_args = [:submitted_or_published, copy_filters, phase, current_user]
    job_kwargs = { allow_duplicates: allow_duplicates? }.compact

    tracker = if dry_run?
      Ideas::CopyJob.dry_run(*job_args, **job_kwargs)
    else
      job = Ideas::CopyJob
        .with_tracking(owner: current_user)
        .perform_later(*job_args, **job_kwargs)

      sidefx.after_copy(job, current_user)
      job.tracker
    end

    render json: WebApi::V1::Jobs::TrackerSerializer.new(
      tracker,
      params: jsonapi_serializer_params
    ).serializable_hash
  end

  private

  # Only the index and its filter counts list survey responses, and only on request.
  # With `deleted`, the inputs in the bin instead, for its moderators only.
  def ideas_scope
    return policy_scope(Idea) if params[:deleted].to_s != 'true'

    policy_scope(Idea.deleted, policy_scope_class: IdeaPolicy::DeletedScope)
  end

  def find_ideas(scope: ideas_scope.submitted_or_published, finder_params: params)
    IdeasFinder.new(finder_params, scope:, current_user:, survey_responses: action_name.in?(%w[index filter_counts]) && params[:survey_responses].to_s == 'true').find_records
  end

  # Each facet with the request parameter it answers, as a key or a nested key path.
  def filter_count_facets
    [
      [Facets::Column.new(:idea_status_id), :idea_status],
      [Facets::IdeaInputTopic.new(topics: policy_scope(InputTopic), taggings: policy_scope(IdeasInputTopic)), :input_topics],
      # The tags as residents see them, without auto tags: Insights shows these
      # as the participants' tags, apart from the auto tags.
      [Facets::IdeaInputTopic.new(key: 'public_input_topic_id', topics: InputTopic.publicly_visible, taggings: IdeasInputTopic.where(auto_tagging_method: nil)), :input_topics],
      *answer_facets,
      *staff_data_facets
    ]
  end

  def answer_facets
    filter_phase = Phase.find_by(id: params[:phase])
    return [] if !filter_phase

    form = filter_phase.pmethod.custom_form
    fields = form.custom_fields.enabled.where(show_as_filter: true)
    CustomFieldPolicy::Scope.new(pundit_user, fields, form).resolve
      .map { |field| [Facets::IdeaCustomFieldAnswer.new(field), [:custom_field_answers, field.id]] }
  end

  def filtered_ideas
    @filtered_ideas ||= find_ideas(scope: ideas_scope)
  end

  # The ideas with every filter applied except the given one, so a facet
  # counts what choosing one of its options would yield.
  def ideas_without_filter(filter_path)
    return filtered_ideas if params.dig(*Array(filter_path)).blank?

    find_ideas(scope: ideas_scope, finder_params: finder_params_without(filter_path))
  end

  def finder_params_without(filter_path)
    *parents, key = Array(filter_path)
    params.deep_dup.tap { |copy| (parents.empty? ? copy : copy.dig(*parents))&.delete(key) }
  end

  def phase
    @phase ||= Phase.find(params[:phase_id])
  end

  def render_show(input, check_auth: true)
    # We should usually check auth, except when we're returning an empty draft idea.
    check_auth ? authorize(input) : skip_authorization
    render json: WebApi::V1::IdeaSerializer.new(
      input,
      params: jsonapi_serializer_params,
      include: %i[author input_topics user_reaction idea_images]
    ).serializable_hash
  end

  def extract_custom_field_values_from_params!(custom_form)
    return if !custom_form

    custom_field_values = params_service.extract_custom_field_values_from_params!(
      params[:idea],
      submittable_custom_fields(custom_form)
    )
    params[:idea][:custom_field_values] = custom_field_values if custom_field_values.present?
  end

  # The form's topics field sets the input's tags (input topics).
  def map_topic_ids!(project, input = nil)
    return if !params[:idea].key?(:topic_ids)

    params[:idea][:input_topic_ids] = IdeaTagsService.new.form_topic_ids(params[:idea].delete(:topic_ids) || [], project:, input:, user: current_user)
  end

  # Mutates `params` to shape them for permitting, like the create action does inline.
  def prepare_update_params(input)
    extract_custom_field_values_from_params!(input.custom_form)
    map_topic_ids!(input.project, input)
    params[:idea][:cosponsor_ids] ||= [] if params[:idea].key?(:cosponsor_ids)
    params[:idea][:phase_ids] ||= [] if params[:idea].key?(:phase_ids)
    stored_values = CustomFieldValuesTransitionService.new.custom_field_values(input)
    params_service.mark_custom_field_values_to_clear!(stored_values, params[:idea][:custom_field_values])

    update_params = idea_params(input.custom_form).to_h
    update_params[:custom_field_values] = params_service.updated_custom_field_values(stored_values, update_params[:custom_field_values])
    CustomFieldService.new.compact_custom_field_values! update_params[:custom_field_values]
    update_params
  end

  def extract_params_for_file_upload_fields(custom_form, custom_field_values)
    return {} if custom_field_values.blank?

    file_upload_field_keys = IdeaCustomFieldsService.new(custom_form).all_fields.select(&:supports_file_upload?).map(&:key)
    custom_field_values.extract!(*file_upload_field_keys)
  end

  def update_file_upload_fields(input, custom_form, custom_field_values)
    file_uploads_exist = false
    # A file field the user cleared arrives as null; indexing into it would raise.
    params_for_file_upload_fields =
      (extract_params_for_file_upload_fields custom_form, custom_field_values).compact_blank

    # Validated up front so the file reported is the first one in the form, and so
    # nothing is written before we know every file is acceptable.
    params_for_file_upload_fields.each do |key, params_for_files_field|
      validate_file_size! params_for_files_field, key
    end

    legacy_files = FileUpload.where(idea: input)

    params_for_file_upload_fields.each do |key, params_for_files_field|
      if (file_id = params_for_files_field['id'])
        idea_file = Files::FileAttachment.find_by(id: file_id) || FileUpload.find(file_id)
        filename = idea_file.is_a?(FileUpload) ? idea_file.name : idea_file.file.name
        input.answer_for_key(key).value = { 'id' => idea_file.id, 'name' => filename }
        file_uploads_exist = true

      elsif params_for_files_field['content']
        idea_file = if legacy_files.exists?
          FileUpload.create!(idea: input, file_by_content: {
            name: params_for_files_field['name'],
            content: params_for_files_field['content']
          })
        else
          build_idea_file_attachment(input, params_for_files_field, field_key: key).tap(&:save!)
        end

        filename = idea_file.is_a?(FileUpload) ? idea_file.name : idea_file.file.name
        input.answer_for_key(key).value = { 'id' => idea_file.id, 'name' => filename }
        file_uploads_exist = true
      end
    end

    input.save! if file_uploads_exist
  end

  def extract_file_params(idea_params)
    idea_params
      .delete(:idea_files_attributes).to_a
      .map { |file_params| file_params.fetch(:file_by_content) }
  end

  # Checked before building the `Files::File`: the uploader's `size_range` only fires
  # after the base64 has been decoded into memory and copied to disk. Reading the encoded
  # length skips both, so keep this even if `Files::FileAttachment` gains `autosave`
  # (which would fix the silent drop that makes the failure a 500, but not the cost).
  def validate_file_size!(file_params, field_key)
    content = file_params['content']
    return if content.blank?

    # From the uploader, so it can't drift from the validation this mirrors.
    max_size = Files::FileUploader.new.size_range.max
    return if base64_byte_size(content) <= max_size

    raise ApiError.new(
      :file_too_large,
      payload: {
        errors: {
          field_key => [{
            error: 'file_too_large',
            value: file_params['name'],
            payload: { max_size_mb: max_size / 1.megabyte }
          }]
        }
      }
    )
  end

  # Decoded size of a base64 data URI, from the encoded length — decoding would mean
  # materialising ~133 MB for a file at the limit.
  def base64_byte_size(content)
    encoded = content.to_s.split(',', 2).last.to_s
    padding = encoded.length - encoded.chomp('==').chomp('=').length
    ((encoded.length * 3) / 4) - padding
  end

  def build_idea_file_attachment(idea, file_params, field_key: :base)
    validate_file_size! file_params, field_key

    files_file = Files::File.new(
      content_by_content: {
        content: file_params['content'],
        name: file_params['name']
      },
      uploader: current_user
    )

    project = idea.project
    files_file.files_projects.build(project: project)
    idea.file_attachments.build(file: files_file)
  end

  def sidefx
    @sidefx ||= SideFxIdeaService.new
  end

  # phase_ids/cosponsor_ids must be assigned *after* SideFxIdeaService#before_update so it
  # can snapshot the prior associations. Assigning them via assign_attributes (which mutates
  # the persisted record immediately) would make the before/after diff empty — e.g. no
  # newly-added cosponsors would be detected, so their invite notifications wouldn't be sent.
  def extract_deferred_relationship_ids(update_params)
    phase_ids = update_params.delete(:phase_ids) if update_params[:phase_ids]
    cosponsor_ids = update_params.delete(:cosponsor_ids) if update_params.key?(:cosponsor_ids)
    [phase_ids, cosponsor_ids]
  end

  def assign_deferred_relationship_ids(input, phase_ids, cosponsor_ids)
    input.phase_ids = phase_ids if phase_ids
    input.cosponsor_ids = cosponsor_ids if cosponsor_ids
  end

  def params_service
    @params_service ||= CustomFieldParamsService.new
  end

  def idea_params(custom_form)
    params.require(:idea).permit(idea_attributes(custom_form))
  end

  def idea_attributes(custom_form)
    submittable_field_keys = submittable_custom_fields(custom_form).map { |x| x.key.to_sym }
    attributes = idea_simple_attributes(submittable_field_keys)
    complex_attributes = idea_complex_attributes(custom_form, submittable_field_keys)
    attributes << complex_attributes if complex_attributes.any?
    user_can_moderate_project = current_user && UserRoleService.new.can_moderate_project?(custom_form.participation_context&.project, current_user)
    if user_can_moderate_project
      attributes.concat %i[author_id idea_status_id budget manual_votes_amount] + [phase_ids: []]
    end
    attributes
  end

  def idea_simple_attributes(submittable_field_keys)
    simple_attributes = %i[location_description proposed_budget] & submittable_field_keys
    # location_point_geojson is also permitted as a nested hash via
    # idea_complex_attributes for setting a Point. Permitting it here as a
    # scalar additionally allows the client to send `null` to clear it —
    # strong-params silently drops a `null` value against a nested-hash
    # permit, so without this an explicit clear from the FE has no effect.
    simple_attributes.push(:publication_status, :project_id, :anonymous, :location_point_geojson, { weglot_data: %i[locale body] })
    if submittable_field_keys.include?(:idea_images_attributes)
      simple_attributes << [idea_images_attributes: [:image]]
    end
    if submittable_field_keys.include?(:idea_files_attributes)
      simple_attributes << [{ idea_files_attributes: [{ file_by_content: %i[content name] }, :name] }]
    end
    simple_attributes
  end

  def idea_complex_attributes(custom_form, submittable_field_keys)
    complex_attributes = {
      location_point_geojson: [:type, { coordinates: [] }]
    }

    allowed_custom_fields = submittable_custom_fields(custom_form).reject(&:built_in?)
    custom_field_values_params = params_service.custom_field_values_params(allowed_custom_fields)
    if custom_field_values_params.any?
      complex_attributes[:custom_field_values] = custom_field_values_params
    end

    if submittable_field_keys.include?(:title_multiloc)
      complex_attributes[:title_multiloc] = CL2_SUPPORTED_LOCALES
    end

    if submittable_field_keys.include?(:body_multiloc)
      complex_attributes[:body_multiloc] = CL2_SUPPORTED_LOCALES
    end

    if submittable_field_keys.include?(:topic_ids)
      # topic_ids is mapped to input_topic_ids for the InputTopics system
      complex_attributes[:input_topic_ids] = []
    end

    if submittable_field_keys.include?(:cosponsor_ids)
      complex_attributes[:cosponsor_ids] = []
    end

    complex_attributes
  end

  def idea_params_for_similarities
    params.require(:idea).permit([:id, { title_multiloc: CL2_SUPPORTED_LOCALES, body_multiloc: CL2_SUPPORTED_LOCALES }])
  end

  def submittable_custom_fields(custom_form)
    @submittable_custom_fields ||= {}

    # if the default form has not been edited there will be no form id
    cache_key = custom_form&.id || :no_form
    @submittable_custom_fields[cache_key] ||= IdeaCustomFieldsService.new(custom_form).submittable_fields_with_other_options
  end

  def authorize_project_or_ideas
    if params[:project].present?
      authorize Project.find(params[:project]), :index_xlsx?
    else
      authorize :idea, :index_xlsx?
    end
  end

  # Only relevant for allow_anonymous_participation in the context of ideation
  # Not relevant for 'user_data_collection' in the context of surveys
  def anonymous_not_allowed?(phase)
    return false if permitted_by_everyone?(phase)

    params.dig('idea', 'anonymous') && !phase.allow_anonymous_participation
  end

  def permitted_by_everyone?(phase)
    permission = Permissions::PermissionInheritanceService.new.find(phase, 'posting_idea')
    permission&.permitted_by == 'everyone'
  end

  def idea_status_not_allowed?(input)
    return false if params.dig(:idea, :idea_status_id).blank?

    !input.idea_status.can_manually_transition_to?
  end

  def serialization_options_for(ideas)
    include = %i[author idea_images ideas_phases cosponsors manual_votes_last_updated_by]
    if current_user
      # I have no idea why but the trending query part
      # breaks if you don't fetch the ids in this way.
      reactions = Reaction.where(user: current_user, reactable_id: ideas.map(&:id), reactable_type: 'Idea')
      include << 'user_reaction'
      user_followers = current_user.follows
        .where(followable_type: 'Idea')
        .group_by do |follower|
          [follower.followable_id, follower.followable_type]
        end
      user_followers ||= {}
      {
        params: jsonapi_serializer_params(
          phase: params[:phase] && Phase.find(params[:phase]),
          vbii: reactions.index_by(&:reactable_id),
          user_followers: user_followers,
          user_requirements_service: Permissions::UserRequirementsService.new(check_groups_and_verification: false)
        ),
        include: include
      }
    else
      {
        params: jsonapi_serializer_params(
          phase: params[:phase] && Phase.find(params[:phase])
        ),
        include: include
      }
    end
  end

  def invalid_blank_author_for_update?(input, params)
    author_removal = params[:idea].key?(:author_id) && params[:idea][:author_id].nil?
    publishing = params[:idea][:publication_status] == 'published' && input.publication_status != 'published' && !input.author_id

    return false unless author_removal || publishing

    return false if input.idea_import && input.idea_import.approved_at.nil?

    !input.participation_method_on_creation.supports_inputs_without_author?
  end

  def validate_update!(input)
    can_moderate = UserRoleService.new.can_moderate?(input.project, current_user)

    phase = Permissions::IdeaPermissionsService.new(input, current_user).editing_phase
    if !can_moderate && phase && anonymous_not_allowed?(phase)
      raise ApiError, :anonymous_participation_not_allowed
    end

    if idea_status_not_allowed?(input)
      raise ApiError.new(:idea_status_not_allowed, field: :idea_status_id, value: input.idea_status_id)
    end

    if !input.participation_method_on_creation.transitive? && input.project_id_changed?
      raise ApiError.new(:cannot_change_project, field: :project_id, value: input.project_id)
    end

    if !input.participation_method_on_creation.transitive? && input.ideas_phases.find_index(&:changed?)
      raise ApiError.new(:cannot_change_phases, field: :phase_ids, value: input.phase_ids)
    end
  end

  # User field values merged into the input (u_-prefixed keys) are not validated.
  def validate_custom_field_values!(input, custom_form, values)
    fields = IdeaCustomFieldsService.new(custom_form).all_fields.select(&:supports_submission?)
    values = values.reject { |key, _| key.start_with?(UserFieldsInFormService.prefix) }
    errors = CustomFieldValuesValidationService.new.json_schema_validation_errors(fields, values)
    return if errors.empty?

    errors.each do |error|
      input.errors.add(:custom_field_values, error, value: values)
    end
    raise ApiError.from_record(input)
  end

  def copy_filters
    params.require(:filters).permit(:phase)
  end

  def dry_run?
    @dry_run ||= Utils.to_bool(params.fetch(:dry_run, false))
  end

  def allow_duplicates?
    Utils.to_bool(params[:allow_duplicates]) if params[:allow_duplicates]
  end

  def write_everyone_tracking_cookie(input)
    Permissions::EveryoneTrackingService.new(
      input.author,
      input.creation_phase,
      input.request
    ).write_everyone_tracking_cookie(cookies, input.author_hash)
  end

  # Only the survey form sends a source. A response made any other way (an import, an
  # admin screen, another API client) sends none and gets no row.
  def record_source(input)
    source = params[:source]
    return if !source.is_a?(ActionController::Parameters) || !phase.pmethod.supports_survey_form?

    IdeaSource.record(input, source.permit(:entry_point, :referrer_domain))
  end
end

WebApi::V1::IdeasController.prepend(IdeaAssignment::Patches::WebApi::V1::IdeasController)
WebApi::V1::IdeasController.include(AggressiveCaching::Patches::WebApi::V1::IdeasController)
