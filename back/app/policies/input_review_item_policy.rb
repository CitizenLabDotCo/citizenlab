# frozen_string_literal: true

# Review items hold messages as citizens sent them, so only the managers of
# the item's project see or decide on them.
class InputReviewItemPolicy < ApplicationPolicy
  class Scope < ApplicationPolicy::Scope
    def resolve
      return scope.none if !user&.active?
      return scope.all if user.admin?

      scope.where(phase: Phase.where(project: UserRoleService.new.moderatable_projects(user)))
    end
  end

  def index?
    manages_project?
  end

  def show?
    manages_project?
  end

  def create?
    manages_project?
  end

  def rerun?
    manages_project?
  end

  def approve?
    manages_project?
  end

  def reject?
    manages_project?
  end

  private

  def manages_project?
    project = record.phase&.project
    active? && !!project && UserRoleService.new.can_moderate_project?(project, user)
  end
end
