# frozen_string_literal: true

class WebApi::V1::AdminPublicationsController < ApplicationController
  skip_before_action :authenticate_user
  before_action :set_admin_publication, only: %i[reorder show]

  # A nested query param where a scalar is expected (`?publication_statuses[x]=y`) makes
  # ActiveRecord raise "can't cast ActionController::Parameters". That's bad input → 400,
  # not a 500. Other TypeErrors are re-raised.
  rescue_from TypeError do |exception|
    raise exception unless exception.message.start_with?("can't cast ActionController::Parameters")

    # Can't re-raise as ApiError here (rescue_from doesn't chain), so render its payload directly.
    error = ApiError.new(:invalid_filter_parameter, status: 400)
    render json: error.payload, status: error.status
  end

  def index
    admin_publications = policy_scope(AdminPublication.includes(:parent))
    admin_publications = apply_projects_listed_scope(admin_publications)
    admin_publications = admin_publication_filterer.filter(admin_publications, params.merge(current_user: current_user))

    admin_publications = case params[:sort]
    when 'title_multiloc'
      admin_publications.sorted_by_title_multiloc(current_user, 'ASC')
    when '-title_multiloc'
      admin_publications.sorted_by_title_multiloc(current_user, 'DESC')
    when nil
      admin_publications.order('admin_publications.ordering ASC')
    else
      raise ApiError.new(:unsupported_sort_parameter, status: 400)
    end

    @admin_publications = paginate admin_publications

    included = []

    if params[:include_publications] == 'true'
      @admin_publications = includes_publications(@admin_publications)
      included = included_for_publications
    else
      @admin_publications = @admin_publications.includes(:publication, :children)
    end

    render json: linked_json(
      @admin_publications,
      WebApi::V1::AdminPublicationSerializer,
      params: jsonapi_serializer_params(
        visible_children_count_by_parent_id: admin_publication_filterer.visible_children_counts_by_parent_id,
        user_requirements_service: Permissions::UserRequirementsService.new(check_groups_and_verification: false)
      ),
      include: included
    )
  end

  # For use with 'Selected items' homepage widget.
  # Returns non-draft admin_publications for specified IDs, ordered by order of the specified IDs.
  # => [AdminPublication]
  def index_select_and_order_by_ids
    # ids should be an explicit id array; anything else is an empty selection
    ids = params[:ids].is_a?(Array) ? params[:ids].select { |id| id.is_a?(String) } : []

    visible_not_draft_admin_publications = policy_scope(AdminPublication.includes(:parent)).not_draft
    admin_publications = admin_publication_filterer.filter(visible_not_draft_admin_publications,
      params.merge(current_user: current_user, remove_not_allowed_parents: true))

    # Performance-wise it is not optimal to break the query-chain like this, but it avoids a conflict
    # between the in_order_of method and SELECT_DISTINCT that can be included elsewhere in the query chain.
    # Since we do not expect large collections to be selected for this widget, this is an acceptable trade-off.
    subquery = admin_publications.where(id: ids).select(:id).distinct
    admin_publications = AdminPublication.where(id: subquery).in_order_of(:id, ids)

    @admin_publications = paginate admin_publications
    @admin_publications = includes_publications(@admin_publications)

    authorize @admin_publications, :index_select_and_order_by_ids?

    render json: linked_json(
      @admin_publications,
      WebApi::V1::AdminPublicationSerializer,
      params: jsonapi_serializer_params(
        visible_children_count_by_parent_id: admin_publication_filterer.visible_children_counts_by_parent_id,
        user_requirements_service: Permissions::UserRequirementsService.new(check_groups_and_verification: false)
      ),
      include: included_for_publications
    )
  end

  def reorder
    # The 'ordering' parameter should be a number representing the target
    # position of the admin_publication in the list of its siblings.
    # It is NOT an index! It indicates which item it should replace based on the
    # value of the 'ordering' attribute.
    # So for example, AdminPublication.pluck(:id, :ordering) could return something like
    # [['a', 2], ['b', 3], ['c', 4]]
    # To then move 'a' to the position of 'b', you would do
    # web_api/v1/admin_publications/a/reorder?ordering=3
    if @admin_publication.insert_at(permitted_attributes(@admin_publication)[:ordering])
      SideFxAdminPublicationService.new.after_update(@admin_publication, current_user)
      render json: WebApi::V1::AdminPublicationSerializer.new(
        @admin_publication,
        params: jsonapi_serializer_params
      ).serializable_hash, status: :ok
    else
      render json: { errors: @admin_publication.errors.details }, status: :unprocessable_entity
    end
  end

  def status_counts
    authorize :admin_publication, :status_counts

    admin_publication_filterer = AdminPublicationsFilteringService.new
    admin_publications = policy_scope(AdminPublication.includes(:parent))
    admin_publications = apply_projects_listed_scope(admin_publications)
    admin_publications = admin_publication_filterer.filter(admin_publications, params)

    counts = admin_publications.group(:publication_status).count

    render json: raw_json({ status_counts: counts })
  end

  def show
    render json: WebApi::V1::AdminPublicationSerializer.new(
      @admin_publication,
      params: jsonapi_serializer_params
    ).serializable_hash, status: :ok
  end

  def tree_view
    authorize :admin_publication, :tree_view
    nodes = TreeViewService.new.generate_tree
    render json: raw_json({ nodes: })
  end

  private

  def set_admin_publication
    @admin_publication = AdminPublication.find params[:id]
    authorize @admin_publication
  end

  def admin_publication_filterer
    @admin_publication_filterer ||= AdminPublicationsFilteringService.new
  end

  def includes_publications(admin_publications)
    admin_publications.includes(
      {
        publication: [
          { phases: [:reports, :custom_form, { permissions: [:groups], project: :admin_publication }] },
          :admin_publication,
          :images,
          :project_images,
          :content_builder_layouts
        ]
      },
      :children
    )
  end

  def included_for_publications
    %i[
      publication
      publication.avatars
      publication.project_images
      publication.images
      publication.current_phase
      publication.phases
    ]
  end

  def apply_projects_listed_scope(admin_publications_scope)
    # By default, this endpoint will remove unlisted projects that the user cannot moderate.
    # But if the `remove_all_unlisted` parameter is set to 'true', it will
    # even remove all unlisted projects.
    listed_projects = if params[:remove_all_unlisted] == 'true'
      ProjectsListedScopeService.new.remove_unlisted_projects(Project.all)
    else
      ProjectsListedScopeService.new.remove_unlisted_that_user_cannot_moderate(
        Project.all,
        current_user
      )
    end

    admin_publications_scope.where(
      "(admin_publications.publication_type != 'Project') OR " \
      "(admin_publications.publication_type = 'Project' AND admin_publications.publication_id IN (?))",
      listed_projects.select(:id)
    )
  end
end

WebApi::V1::AdminPublicationsController.include(AggressiveCaching::Patches::WebApi::V1::AdminPublicationsController)
