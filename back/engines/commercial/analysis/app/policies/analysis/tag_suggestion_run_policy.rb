# frozen_string_literal: true

module Analysis
  # Suggestions read the inputs and lead to tagging them, so only those who
  # manage the project can ask for them, and only where AI analysis is on.
  class TagSuggestionRunPolicy < ApplicationPolicy
    def create?
      active? && AppConfiguration.instance.feature_activated?('analysis') && can_moderate?
    end

    def show?
      active? && can_moderate?
    end

    def accept?
      show?
    end

    private

    def can_moderate?
      project = record.phase&.project
      !!project && ::UserRoleService.new.can_moderate_project?(project, user)
    end
  end
end
