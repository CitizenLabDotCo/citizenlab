# frozen_string_literal: true

class WebApi::V1::ProjectsController < ApplicationController
  before_action :set_project, only: %i[show update destroy index_xlsx votes_by_user_xlsx votes_by_input_xlsx refresh_preview_token destroy_participation_data publication_recipient_count]
  before_action :authorize_project, only: %i[show update destroy index_xlsx votes_by_user_xlsx votes_by_input_xlsx refresh_preview_token destroy_participation_data publication_recipient_count]

  skip_before_action :authenticate_user
  skip_after_action :verify_policy_scoped, only: :index

  def index
    # Hidden community monitor project not included by default via AdminPublication policy scope
    policy_context[:include_hidden] = true if params[:include_hidden] == 'true'

    publications = policy_scope(AdminPublication)
    publications = AdminPublicationsFilteringService.new.filter(publications, params.merge(current_user: current_user))
      .where(publication_type: Project.name)

    # Not very satisfied with this ping-pong of SQL queries (knowing that the
    # AdminPublicationsFilteringService is also making a request on projects).
    # But could not find a way to eager-load the polymorphic type in the publication
    # scope.

    # `includes` tries to be smart & use joins here, but it makes the query complex and slow. So, we use `preload`.
    # Using `pluck(:publication_id)` instead of `select(:publication_id)` also helps if used with `includes`,
    # but it doesn't make any difference with `preload`. Still using it in case the query changes.
    @projects = Project.where(id: publications.pluck(:publication_id)).ordered

    # By default, this endpoint will remove unlisted projects that the user cannot moderate.
    # But if the `remove_all_unlisted` parameter is set to 'true', it will
    # even remove all unlisted projects.
    @projects = if params[:remove_all_unlisted] == 'true'
      ProjectsListedScopeService.new.remove_unlisted_projects(@projects)
    else
      ProjectsListedScopeService.new.remove_unlisted_that_user_cannot_moderate(
        @projects,
        current_user
      )
    end

    @projects = paginate @projects
    @projects = @projects.preload(
      :project_images,
      :areas,
      :global_topics,
      :content_builder_layouts, # Defined in ContentBuilder engine
      phases: [:reports, { permissions: [:groups] }],
      admin_publication: [:children]
    )

    user_followers = current_user&.follows
      &.where(followable_type: 'Project')
      &.group_by do |follower|
        [follower.followable_id, follower.followable_type]
      end
    user_followers ||= {}

    publication_email_enabled_per_project = EmailCampaigns::Campaigns::ProjectPublished
      .where(context_id: @projects.map(&:id))
      .to_h { |campaign| [campaign.context_id, campaign.enabled] }

    instance_options = {
      user_followers: user_followers,
      visible_children_count_by_parent_id: {}, # projects don't have children
      publication_email_enabled_per_project: publication_email_enabled_per_project,
      # Cannot use `find_sole_by` here: the global ProjectPublished campaign is normally seeded by
      # AssureCampaignsService on tenant finalization, but isn't guaranteed in every environment
      # (notably test fixtures), so we fall back to treating a missing global campaign as enabled.
      global_publication_email_enabled: EmailCampaigns::Campaigns::ProjectPublished.find_by(context_id: nil)&.enabled != false
    }

    render json: linked_json(
      @projects,
      WebApi::V1::ProjectSerializer,
      params: project_serializer_params(instance_options),
      include: %i[admin_publication project_images current_phase highlighted_phase]
    )
  end

  # For use with 'Finished or archived' homepage widget. Uses ProjectMiniSerializer.
  # Returns projects that are either ( published AND (finished OR have a last phase that contains a report))
  # OR are archived, ordered by last phase end_at (endless phases first, projects without phases last),
  # creation date second and ID third.
  # => [Project]
  def index_finished_or_archived
    projects = policy_scope(Project)
    projects = ProjectsListedScopeService.new.remove_unlisted_projects(projects)
    projects = ProjectsFinderService.new(projects, current_user, params).finished_or_archived

    @projects = paginate projects
    @projects = @projects.includes(:project_images, phases: [:reports, { permissions: [:groups] }])

    authorize @projects, :index_finished_or_archived?

    base_render_mini_index
  end

  # For use with 'For you' homepage widget. Uses ProjectMiniSerializer.
  # Returns all published projects that are visible to user
  # AND (are followed by user OR relate to an idea, area, topic or folder followed by user),
  # ordered by the follow created_at (most recent first).
  def index_for_followed_item
    projects = policy_scope(Project)
    projects = ProjectsListedScopeService.new.remove_unlisted_projects(projects)
    projects = projects.not_draft
    projects = ProjectsFinderService.new(projects, current_user).followed_by_user

    @projects = paginate projects
    @projects = @projects.includes(:project_images, phases: [:reports, { permissions: [:groups] }])

    authorize @projects, :index_for_followed_item?

    base_render_mini_index
  end

  # For use with 'Open to participation' homepage widget. Uses ProjectMiniSerializer.
  # Returns all published projects that are visible to user
  # AND in an active participatory phase (where user can do something).
  # Ordered by the end date of the current phase, soonest first (nulls last).
  def index_with_active_participatory_phase
    projects = policy_scope(Project)
    projects = ProjectsListedScopeService.new.remove_unlisted_projects(projects)
    projects = ProjectsFinderService.new(projects, current_user, params).participation_possible

    @projects = paginate projects
    @projects = @projects.includes(:project_images, phases: [:reports, { permissions: [:groups] }])

    authorize @projects, :index_with_active_participatory_phase?

    base_render_mini_index
  end

  # For use with 'Areas or topics' homepage widget. Uses ProjectMiniSerializer.
  # If :areas param: Returns all non-draft projects that are visible to user, for the selected areas.
  # Else: Returns all non-draft projects that are visible to user, for the areas user follows or for all-areas.
  # Ordered by created_at, newest first.
  def index_for_areas
    projects = policy_scope(Project)
    projects = ProjectsListedScopeService.new.remove_unlisted_projects(projects)
    projects = ProjectsFinderService.new(projects, current_user, params).projects_for_areas

    @projects = paginate projects
    @projects = @projects.includes(:project_images, phases: [:reports, { permissions: [:groups] }])

    authorize @projects, :index_for_areas?

    base_render_mini_index
  end

  # For use with 'Areas or topics' homepage widget. Uses ProjectMiniSerializer.
  # Returns all non-draft projects that are visible to user, for the selected topics.
  # Ordered by created_at, newest first.
  def index_for_topics
    projects = policy_scope(Project)
    projects = ProjectsListedScopeService.new.remove_unlisted_projects(projects)
    projects = projects
      .not_draft
      .with_some_global_topics(params[:topics])
      .order(created_at: :desc)

    @projects = paginate projects
    @projects = @projects.includes(:project_images, phases: [:reports, { permissions: [:groups] }])

    authorize @projects, :index_for_topics?

    base_render_mini_index
  end

  def index_for_admin
    projects = policy_scope(Project).not_hidden
    projects = ProjectsListedScopeService.new.remove_unlisted_that_user_cannot_moderate(
      projects,
      current_user
    )
    projects = ProjectsFinderAdminService.execute(projects, params, current_user: current_user)

    projects = paginate projects
    projects = projects.includes(:space, phases: [:reports, :custom_form, { permissions: [:groups], project: :admin_publication }], admin_publication: [:parent], project_images: [], groups: [])

    moderators_per_project = UserRoleService.new.moderators_per_project(
      projects.pluck(:id)
    )

    authorize projects, :index_for_admin?

    render json: linked_json(
      projects,
      WebApi::V1::ProjectMiniAdminSerializer,
      params: jsonapi_serializer_params(
        moderators_per_project:
      ),
      include: %i[phases project_images groups moderators]
    )
  end

  def show
    render json: WebApi::V1::ProjectSerializer.new(
      @project,
      params: jsonapi_serializer_params.merge(use_cache: params[:use_cache], request: request),
      include: %i[admin_publication project_images current_phase highlighted_phase avatars]
    ).serializable_hash
  end

  def by_slug
    @project = Project.find_by!(slug: params[:slug])
    authorize @project
    show
  end

  def create
    project = Project.new(create_params)
    sidefx.before_create(project, current_user)

    created = Project.transaction do
      save_project(project).tap do |saved|
        sidefx.after_create(project, current_user) if saved
      end
    end

    if created
      render json: WebApi::V1::ProjectSerializer.new(
        project,
        params: jsonapi_serializer_params,
        include: [:admin_publication]
      ).serializable_hash, status: :created
    else
      render json: { errors: project.errors.details }, status: :unprocessable_entity
    end
  end

  def copy
    source_project = Project.find(params[:id])

    # The authorization of this action is more complex than usual. It works in two steps:
    # - Check if the user can copy the source project.
    # - Check if the user can create the project that results from the copy.
    # In between these two steps, there is a third authorization check that is an optimization that allows us to
    # return early in some cases.
    authorize(source_project)
    dest_folder = source_project.folder if UserRoleService.new.can_moderate?(source_project.folder, current_user)
    # A copy kept in the folder must stay in the folder's space. Without a
    # folder, it keeps the space only if the user can moderate it. Otherwise it
    # goes to the root, where moderators may create drafts.
    dest_space = if dest_folder
      dest_folder.space
    elsif UserRoleService.new.can_moderate?(source_project.space, current_user)
      source_project.space
    end

    # Optimization: We perform the authorization on a dummy project that resembles the result of the copy. This
    # approach allows us to return early in some cases without performing the actual copy, which can be expensive.
    # The dummy project must be `save`d before the authorization check to ensure the admin publication is created.
    # A final authorization check is performed afterward on the actual copied project.
    Project.transaction do
      source_project.dup.tap do |p|
        p.assign_attributes(
          slug: nil,
          default_assignee_id: nil,
          space: dest_space,
          admin_publication_attributes: {
            publication_status: 'draft',
            parent_id: dest_folder&.admin_publication&.id
          }
        )

        p.save!
        authorize(p, :create?)
      end

      raise ActiveRecord::Rollback
    end

    start_time = Time.now
    project = Project.transaction do
      copy = LocalProjectCopyService.new.copy(source_project, dest_folder: dest_folder, dest_space: dest_space)
      authorize(copy, :create?)
    end

    sidefx.after_copy(source_project, project, current_user, start_time)

    render json: WebApi::V1::ProjectSerializer.new(
      project,
      params: jsonapi_serializer_params,
      include: [:admin_publication]
    ).serializable_hash, status: :created
  rescue ActiveRecord::LockWaitTimeout
    # Another copy that gets the same slug is still running.
    render json: { errors: { base: [{ error: 'copy_in_progress' }] } }, status: :conflict
  end

  def update
    process_due_status_transition(@project)
    policy_context[:prior_record] = Project.find(@project.id)
    @project.assign_attributes(update_params)
    keep_completed_setup_steps(@project)
    remove_image_if_requested!(@project, update_params, :header_bg)

    # Authorize again here (in addition to the :authorize_project before_action)
    # so ProjectPolicy#update? can inspect pending changes via dirty tracking —
    # notably the rules around moving the project between folders / to root.
    authorize @project

    sidefx.before_update(@project, current_user)

    publication_email_enabled = params.dig(:project, :publication_email_enabled)

    if save_project(@project)
      sidefx.after_update(@project, current_user, publication_email_enabled:)
      render json: WebApi::V1::ProjectSerializer.new(
        @project,
        params: jsonapi_serializer_params,
        include: [:admin_publication]
      ).serializable_hash, status: :ok
    else
      render json: { errors: @project.errors.details }, status: :unprocessable_entity, include: ['project_images']
    end
  end

  def destroy
    process_due_status_transition(@project)
    sidefx.before_destroy(@project, current_user)
    if @project.destroy
      sidefx.after_destroy(@project, current_user)
      head :ok
    else
      head :internal_server_error
    end
  end

  def refresh_preview_token
    @project.refresh_preview_token

    sidefx.before_update(@project, current_user)
    @project.save!
    sidefx.after_update(@project, current_user)

    render json: WebApi::V1::ProjectSerializer.new(
      @project,
      params: jsonapi_serializer_params,
      include: [:admin_publication]
    ).serializable_hash, status: :ok
  end

  def index_xlsx
    I18n.with_locale(current_user.locale) do
      idea_ids = Array(params[:ideas]).compact_blank.presence
      xlsx = Export::Xlsx::InputsGenerator.new.generate_inputs_for_project(@project.id, idea_ids: idea_ids)
      send_data xlsx, type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', filename: 'inputs.xlsx'
    end
  end

  def votes_by_user_xlsx
    if @project.phases.where(participation_method: 'voting').present?
      I18n.with_locale(current_user&.locale) do
        xlsx = Export::Xlsx::ProjectBasketsVotesGenerator.new.generate_project_baskets_votes_xlsx(@project)
        send_data xlsx, type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          filename: 'votes_by_user.xlsx'
      end

      sidefx.after_votes_by_user_xlsx(@project, current_user)
    else
      raise 'Project has no voting phase.'
    end
  end

  def votes_by_input_xlsx
    if @project.phases.where(participation_method: 'voting').present?
      I18n.with_locale(current_user&.locale) do
        xlsx = Export::Xlsx::ProjectIdeasVotesGenerator.new.generate_project_ideas_votes_xlsx @project
        send_data xlsx, type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          filename: 'votes_by_input.xlsx'
      end

      sidefx.after_votes_by_input_xlsx(@project, current_user)
    else
      raise 'Project has no voting phase.'
    end
  end

  def destroy_participation_data
    ParticipantsService.new.destroy_participation_data(@project)
    sidefx.after_destroy_participation_data(@project, current_user)

    render json: WebApi::V1::ProjectSerializer.new(
      @project,
      params: jsonapi_serializer_params,
      include: [:admin_publication]
    ).serializable_hash, status: :ok
  end

  def community_monitor
    project = CommunityMonitorService.new.find_or_create_project(current_user)

    authorize project

    render json: WebApi::V1::ProjectSerializer.new(
      project,
      params: jsonapi_serializer_params.merge(request: request),
      include: %i[current_phase]
    ).serializable_hash
  end

  def publication_recipient_count
    # Temporarily pretend the project is published (in-memory only) to compute the list
    # of recipients, even for draft projects.
    @project.admin_publication.publication_status = 'published'
    notification_recipients = Notifications::ProjectPublished.recipients(@project)
    opt_outs = EmailCampaigns::Consent.where(campaign_type: 'EmailCampaigns::Campaigns::ProjectPublished', consented: false)
    recipients = notification_recipients.where.not(id: opt_outs.select(:user_id))

    render json: raw_json({ count: recipients.count })
  end

  def participant_counts
    projects = policy_scope(Project)
      .where(id: params[:project_ids])
      .includes(:phases)

    authorize projects, :participant_counts?

    participant_counts = ParticipantsService.new
      .projects_participants_counts(projects)

    render json: raw_json({ participant_counts: participant_counts })
  end

  private

  def sidefx
    @sidefx ||= SideFxProjectService.new
  end

  def save_project(project)
    ActiveRecord::Base.transaction do
      project.save.tap do |saved|
        if saved
          # The project must be saved before performing the authorization because it requires
          # the admin publication to be created.
          authorize(project)
        else
          skip_authorization
        end
      end
    end
  end

  def set_project
    @project = Project.find(params[:id])
  end

  def authorize_project
    authorize @project
  end

  def process_due_status_transition(publication)
    admin_pub = publication.admin_publication
    return unless admin_pub.scheduled_at&.<(Time.current)

    ProcessScheduledPublicationTransitionsJob.perform_now(admin_pub)
  end

  def create_params
    @create_params ||= permitted_attributes(Project).tap do |project_params|
      admin_pub_attrs = project_params[:admin_publication_attributes]
      assign_scheduled_by(admin_pub_attrs) if admin_pub_attrs
    end
  end

  def update_params
    @update_params ||= begin
      # When area_ids or global_topic_ids is sent as nil, they are dropped entirely by
      # strong parameters since it expects an array. Converting nil to [] ensures the
      # association is cleared as intended.
      params[:project][:area_ids] ||= [] if params[:project].key?(:area_ids)
      params[:project][:global_topic_ids] ||= [] if params[:project].key?(:global_topic_ids)

      permitted_attributes(@project).tap do |project_params|
        admin_pub_attrs = project_params[:admin_publication_attributes]
        assign_scheduled_by(admin_pub_attrs) if admin_pub_attrs
      end
    end
  end

  # Merge, so a client with a stale copy can't drop steps the server added.
  def keep_completed_setup_steps(project)
    return unless project.completed_setup_steps_changed?

    project.completed_setup_steps = project.completed_setup_steps_was | project.completed_setup_steps
  end

  def assign_scheduled_by(admin_publication_attrs)
    attrs = admin_publication_attrs.slice(:scheduled_status, :scheduled_at)
    return if attrs.keys.blank?

    scheduling = attrs.values.any?
    admin_publication_attrs[:scheduled_by_id] = scheduling ? current_user.id : nil
  end

  def project_serializer_params(extra_params = {})
    jsonapi_serializer_params(
      user_requirements_service: Permissions::UserRequirementsService.new(check_groups_and_verification: false),
      **extra_params
    )
  end

  def base_render_mini_index
    render json: linked_json(
      @projects,
      WebApi::V1::ProjectMiniSerializer,
      params: project_serializer_params,
      include: %i[project_images highlighted_phase]
    )
  end
end

WebApi::V1::ProjectsController.include(AggressiveCaching::Patches::WebApi::V1::ProjectsController)
