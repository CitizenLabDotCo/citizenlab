# frozen_string_literal: true

class ProjectPolicy < ApplicationPolicy
  class Scope < ApplicationPolicy::Scope
    def resolve
      @scope = scope.includes(:admin_publication)

      # Resolves the scope as a disjunction (OR) of scopes, one scope (= one clause) for each 'role' a user can have.
      # It entails that scopes does not have to be redundant. In other words, each sub-scope (clause) should aim to
      # include only the projects to which this role gives access (without repeating projects to which lesser roles
      # of the user gives access).
      moderator_scope = user&.active? ? UserRoleService.new.moderatable_projects(user, scope) : scope.none

      moderator_scope
        .or(resolve_for_visitor)
        .or(resolve_for_normal_user)
    end

    private

    # Filter the scope for a user that is not logged in.
    def resolve_for_visitor
      publicly_visible = scope.publicly_visible
      publicly_visible.not_draft
        .or(publicly_visible.draft.where(preview_token: context[:project_preview_token]))
    end

    def resolve_for_normal_user
      return scope.none unless user

      user_groups_visible = scope.user_groups_visible(user)
      user_groups_visible.not_draft
        .or(user_groups_visible.draft.where(preview_token: context[:project_preview_token]))
    end
  end

  # The normal scope: Given this user, which resources can she access?
  # The inverse scope: Given this resource, which users can access it?
  class InverseScope
    attr_reader :record, :scope

    def initialize(record, scope)
      @record = record
      @scope = scope
    end

    def resolve
      return scope.all if record.visible_to == 'public' && !record.admin_publication.draft?

      moderator_scope = UserRoleService.new.moderators_for_project record, scope
      if record.visible_to == 'groups' && !record.admin_publication.draft?
        scope.in_any_group(record.groups).or(moderator_scope)
      else
        moderator_scope
      end
    end
  end

  # The projects a user may analyse with reporting SQL. Not Scope: a moderator can
  # see every public project, but may only analyse the ones they moderate. Same
  # rule as ReportBuilder::LiveGraphDataUnitPolicy.
  class ReportingScope < ApplicationPolicy::Scope
    def resolve
      return scope.none unless user&.active?

      UserRoleService.new.moderatable_projects(user, scope)
    end
  end

  def index_xlsx?
    active_moderator?
  end

  def index_finished_or_archived?
    true
  end

  def index_for_followed_item?
    true
  end

  def index_with_active_participatory_phase?
    true
  end

  def index_for_areas?
    true
  end

  def index_for_topics?
    true
  end

  def index_for_admin?
    user&.admin? || user&.moderator?
  end

  def votes_by_user_xlsx?
    index_xlsx?
  end

  def votes_by_input_xlsx?
    index_xlsx?
  end

  def create?
    return false unless active?
    return true if admin?

    if record.folder
      UserRoleService.new.can_moderate?(record.folder, user)
    elsif record.space
      UserRoleService.new.can_moderate?(record.space, user)
    else
      # Moderators can create draft projects, which then need to be approved.
      record.admin_publication.draft? && user.moderator?
    end
  end

  def show?
    return false if project_not_visible_to_user?

    active_moderator? || project_published_or_archived? || project_preview?
  end

  def by_slug?
    show?
  end

  def update?
    return true if active_admin?
    return active_moderator? unless record.folder_changed? || record.space_changed?

    can_moderate_before_and_after_change?
  end

  def refresh_preview_token?
    update?
  end

  def reorder?
    update?
  end

  def destroy?
    active_admin? || can_moderate_space? || (active_moderator? && record.never_published?)
  end

  def copy?
    active_moderator?
  end

  def destroy_participation_data?
    active_moderator?
  end

  def publication_recipient_count?
    active_moderator?
  end

  def participant_counts?
    user&.admin? || user&.moderator?
  end

  def shared_permitted_attributes
    shared = [
      :slug,
      :header_bg,
      :visible_to,
      :include_all_areas,
      :listed,
      :live_auto_input_topics_enabled,
      {
        title_multiloc: CL2_SUPPORTED_LOCALES,
        description_preview_multiloc: CL2_SUPPORTED_LOCALES,
        area_ids: [],
        global_topic_ids: [],
        header_bg_alt_text_multiloc: CL2_SUPPORTED_LOCALES,
        completed_setup_steps: []
      }
    ]

    shared << :folder_id if user&.admin? || user&.space_moderator? || user&.project_folder_moderator?
    shared << :space_id if user&.admin? || user&.space_moderator?

    if AppConfiguration.instance.feature_activated? 'disable_disliking'
      shared += %i[reacting_dislike_enabled reacting_dislike_method reacting_dislike_limited_max]
    end

    if AppConfiguration.instance.feature_activated? 'participation_location_tracking'
      shared += %i[track_participation_location]
    end

    if AppConfiguration.instance.feature_activated? 'participation_device_tracking'
      shared += %i[track_participation_device]
    end

    shared
  end

  def permitted_attributes_for_create
    shared_permitted_attributes.tap do |attrs|
      nested_attrs = attrs.find { |attr| attr.is_a?(Hash) }
      nested_attrs.deep_merge!({
        admin_publication_attributes: %i[publication_status]
      })
    end
  end

  def permitted_attributes_for_update
    shared_permitted_attributes.tap do |attrs|
      next unless update_status?

      nested_attrs = attrs.find { |attr| attr.is_a?(Hash) }
      nested_attrs.deep_merge!({
        admin_publication_attributes: %i[publication_status scheduled_status scheduled_at]
      })
    end
  end

  def permitted_attributes_for_reorder
    [:ordering]
  end

  def active_moderator?
    return unless active?

    UserRoleService.new.can_moderate_project? record, user
  end

  def community_monitor?
    show?
  end

  private

  def update_status?
    active_admin? || can_moderate_folder? || can_moderate_space? || record.ever_published? || record.review&.approved?
  end

  def can_moderate_folder?
    record.folder && active? && UserRoleService.new.can_moderate?(record.folder, user)
  end

  def can_moderate_space?
    record.space && active? && UserRoleService.new.can_moderate?(record.space, user)
  end

  def can_moderate_before_and_after_change?
    return false unless active?

    service = UserRoleService.new
    service.can_moderate_project?(context[:prior_record], user) &&
      service.can_moderate_project?(record, user)
  end

  def project_preview?
    return false unless record.admin_publication.draft?

    context[:project_preview_token] && context[:project_preview_token] == record.preview_token
  end

  def project_published_or_archived?
    record.admin_publication.published? || record.admin_publication.archived?
  end

  def project_not_visible_to_user?
    return false if user && UserRoleService.new.can_moderate?(record, user)

    record.visible_to == 'admins' ||
      (record.visible_to == 'groups' && !user&.in_any_groups?(record.groups))
  end
end

ProjectPolicy.prepend(Polls::Patches::ProjectPolicy)
ProjectPolicy.prepend(IdeaAssignment::Patches::ProjectPolicy)
ProjectPolicy.prepend(BulkImportIdeas::Patches::ProjectPolicy)
