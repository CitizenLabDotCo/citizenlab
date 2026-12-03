# frozen_string_literal: true

module Analysis
  # Auto-tagging reads the inputs and tags them, so only those who manage the
  # project can start it, and only where its AI analysis method is on: by label
  # with AI analysis, the others with advanced auto-tagging too, as in the AI
  # analysis screen.
  class AutoTagRunPolicy < ApplicationPolicy
    def create?
      active? && method_activated? && can_moderate?
    end

    def show?
      active? && can_moderate?
    end

    private

    def method_activated?
      config = AppConfiguration.instance
      return false if !config.feature_activated?('analysis')

      record.auto_tagging_method == 'label_classification' || config.feature_activated?('advanced_autotagging')
    end

    def can_moderate?
      project = record.phase&.project
      !!project && ::UserRoleService.new.can_moderate_project?(project, user)
    end
  end
end
