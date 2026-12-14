# frozen_string_literal: true

class IdeaPolicy < ApplicationPolicy
  class Scope < ApplicationPolicy::Scope
    def resolve
      project_scope = scope_for(Project)

      if user&.admin?
        scope.all
      elsif user&.moderator? # We do this as a separate logic branch to avoid the moderatable_projects call for normal users
        scope
          .submitted_or_published.where(author: user)
          .or(scope.published.where_pmethod(&:supports_public_visibility?))
          .or(scope.where(id: sponsored_ideas))
          .or(scope.where(project: UserRoleService.new.moderatable_projects(user)))
          .where(project: project_scope)
      elsif user
        scope
          .submitted_or_published.where(author: user)
          .or(scope.published.where_pmethod(&:supports_public_visibility?))
          .or(scope.where(id: sponsored_ideas))
          .where(project: project_scope)
      else
        scope
          .left_outer_joins(project: [:admin_publication])
          .published
          .where_pmethod(&:supports_public_visibility?)
          .where(project: project_scope)
      end
    end

    private

    def sponsored_ideas
      # Small optimization, where we check the feature flag to avoid the extra
      # query, since this feature is turned off way more often than turned on
      return [] unless AppConfiguration.instance.feature_activated?('input_cosponsorship')

      Idea.joins(:cosponsorships).where(cosponsorships: { user_id: user.id })
    end
  end

  # The bin of deleted inputs, for the moderators of their project.
  class DeletedScope < ApplicationPolicy::Scope
    def resolve
      return scope.none if !user&.active?
      return scope.all if user.admin?

      scope.where(project: UserRoleService.new.moderatable_projects(user))
    end
  end

  def index_xlsx?
    active? && (admin? || user&.moderator?)
  end

  def index_mini?
    active_admin?
  end

  def index_survey_submissions?
    active?
  end

  def create?
    return false if user&.blocked?
    return true if active? && UserRoleService.new.can_moderate_project?(record.project, user)

    phase = record.creation_phase_with_fallback
    return false if !phase

    reason = if record.draft?
      draft_denied_reason(phase)
    else
      return false if !active? && !record.participation_method_on_creation.supports_inputs_without_author?

      phase_posting_denied_reason(phase)
    end
    raise_not_authorized(reason) if reason

    (!user || owner?) && policy_for(record.project).show?
  end

  def show?
    return moderates_project? if record.deleted?
    return true if record.draft? && owner?

    if record.participation_method_on_creation.supports_public_visibility?
      return true if record.published? && policy_for(record.project).show?
      return true if record.cosponsors.include?(user)
    end

    active? && (owner? || UserRoleService.new.can_moderate_project?(record.project, user))
  end

  def show_xlsx?
    owner?
  end

  def by_slug?
    show?
  end

  def draft_by_phase?
    show? && owner?
  end

  def update?
    return false if !record.participation_method_on_creation.supports_edits_after_publication? && record.published? && !record.will_be_published?
    return true if (record.draft? && owner?) || (user && UserRoleService.new.can_moderate_project?(record.project, user))
    return false if !active? || !owner?

    permission_action = record.will_be_published? ? 'posting_idea' : 'editing_idea'
    posting_denied_reason = Permissions::IdeaPermissionsService.new(record, user).denied_reason_for_action permission_action
    raise_not_authorized(posting_denied_reason) if posting_denied_reason

    policy_for(record.project).show?
  end

  def destroy?
    (user && UserRoleService.new.can_moderate_project?(record.project, user)) || update?
  end

  # What managers delete waits in the bin, where they can restore it for a
  # while. Only the redesigned Manage view shows the bin, so without it inputs
  # are deleted at once. Residents deleting their own idea delete it at once.
  def move_to_bin?
    AppConfiguration.instance.feature_activated?('project_backoffice_redesign') &&
      record.binnable? && moderates_project?
  end

  def restore?
    record.deleted? && moderates_project?
  end

  def destroy_permanently?
    record.deleted? && moderates_project?
  end

  # Managers can correct the answers of a submitted survey response, which its
  # respondent can no longer change. Each change is kept in the answer history.
  def update_answers?
    return false if !active? || !record.submitted_or_published?
    # Community monitor surveys are left out for now.
    return false if !record.participation_method_on_creation.instance_of?(ParticipationMethod::NativeSurvey)

    UserRoleService.new.can_moderate_project?(record.project, user)
  end

  def answer_edits?
    update_answers?
  end

  # Spam signals are staff data, like the channel an input came in through.
  def dismiss_spam?
    active? && UserRoleService.new.can_moderate_project?(record.project, user)
  end

  # Tags are staff data too, on survey responses as well as on ideas.
  def update_tags?
    active? && UserRoleService.new.can_moderate_project?(record.project, user)
  end

  # Managers can add a survey response they received offline, e.g. on paper.
  def create_manual_response?
    return false if !active?
    # Community monitor surveys are left out for now.
    return false if !record.participation_method_on_creation.instance_of?(ParticipationMethod::NativeSurvey)

    UserRoleService.new.can_moderate_project?(record.project, user)
  end

  private

  def draft_denied_reason(phase)
    reason = phase_posting_denied_reason(phase)
    Permissions::PhasePermissionsService::DEFERRABLE_DENIED_REASONS.include?(reason) ? nil : reason
  end

  def phase_posting_denied_reason(phase)
    Permissions::PhasePermissionsService.new(
      phase,
      user,
      request: record.request # Only present if pmethod.everyone_tracking_enabled? is true
    ).denied_reason_for_action('posting_idea')
  end

  def owner?
    user && record.author_id == user.id
  end

  def moderates_project?
    !!active? && UserRoleService.new.can_moderate_project?(record.project, user)
  end
end

IdeaPolicy.prepend(BulkImportIdeas::Patches::IdeaPolicy)
