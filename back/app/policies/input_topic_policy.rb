# frozen_string_literal: true

class InputTopicPolicy < ApplicationPolicy
  class Scope < ApplicationPolicy::Scope
    # Everyone sees the public tags; moderators also see their projects' internal ones.
    def resolve
      return scope.all if active? && admin?

      public_tags = scope.publicly_visible
      return public_tags if !active?

      moderated_projects = UserRoleService.new.moderatable_projects(user)
      public_tags.or(scope.where(project: moderated_projects))
    end
  end

  def create?
    can_moderate?(Project.find(record.project_id))
  end

  def update?
    can_moderate?(Project.find(record.project_id))
  end

  def move?
    update?
  end

  def destroy?
    update?
  end

  def merge?
    update?
  end

  def show?
    record.publicly_visible? || can_moderate?(record.project)
  end

  def permitted_attributes_for_create
    [
      :icon,
      :parent_id,
      :internal,
      { title_multiloc: CL2_SUPPORTED_LOCALES },
      { description_multiloc: CL2_SUPPORTED_LOCALES }
    ]
  end

  def permitted_attributes_for_update
    permitted_attributes_for_create
  end

  def permitted_attributes_for_move
    %i[position target_id]
  end
end
