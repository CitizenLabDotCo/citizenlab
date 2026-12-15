# frozen_string_literal: true

module Analysis
  # A manager's chats with AI about the inputs of a phase are their own: only
  # they list, rename or delete them, while they still manage the project and
  # AI questions are on.
  #
  # Moved chats (see Chat) belong to nobody: every manager of the phase reads
  # them, and nobody renames, deletes or continues them.
  class ChatPolicy < ApplicationPolicy
    class Scope < ApplicationPolicy::Scope
      def resolve
        return scope.none if !user&.active? || !PhaseQuestionPolicy.ai_questions_on?

        projects = ::UserRoleService.new.moderatable_projects(user)
        scope.where(user:).joins(:phase).where(phases: { project_id: projects })
      end
    end

    def update?
      own? && !record.moved? && phase_questions?
    end

    def destroy?
      update?
    end

    # Asking a question in the chat, or asking one of its questions again.
    def ask?
      update?
    end

    # Giving feedback on an answer in the chat.
    def feedback?
      !record.moved? && phase_questions?
    end

    private

    def own?
      !!user && record.user_id == user.id
    end

    def phase_questions?
      PhaseQuestionPolicy.new(user_context, record.phase).index?
    end
  end
end
