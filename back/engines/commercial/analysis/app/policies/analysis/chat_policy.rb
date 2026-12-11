# frozen_string_literal: true

module Analysis
  # A manager's chats with AI about the inputs of a phase are their own: only
  # they list, rename, delete or restore them, while they still manage the
  # project and AI questions are on.
  class ChatPolicy < ApplicationPolicy
    class Scope < ApplicationPolicy::Scope
      def resolve
        return scope.none if !user&.active? || !PhaseQuestionPolicy.ai_questions_on?

        projects = ::UserRoleService.new.moderatable_projects(user)
        scope.where(user:).joins(:phase).where(phases: { project_id: projects })
      end
    end

    def update?
      own? && PhaseQuestionPolicy.new(user_context, record.phase).index?
    end

    def destroy?
      update?
    end

    def restore?
      update?
    end

    private

    def own?
      !!user && record.user_id == user.id
    end
  end
end
