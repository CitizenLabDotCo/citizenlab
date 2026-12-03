# frozen_string_literal: true

class IdeasInputTopicPolicy < ApplicationPolicy
  class Scope < ApplicationPolicy::Scope
    # The taggings a user may see, so filters, counts and orderings don't give
    # away auto tags: everyone sees the manual ones, moderators also see the
    # auto tags on their projects' inputs, whatever the tag's visibility.
    def resolve
      return scope.all if active? && admin?

      manual = scope.where(auto_tagging_method: nil)
      return manual if !active?

      moderated_inputs = Idea.where(project: UserRoleService.new.moderatable_projects(user))
      manual.or(scope.where(idea_id: moderated_inputs.select(:id)))
    end
  end
end
