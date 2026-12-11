# frozen_string_literal: true

module Analysis
  # Auto-tagging reads the inputs and tags them, so only those who manage the
  # project can start it, and only where the plan has AI analysis and advanced
  # auto-tagging. Unlike the AI analysis screen, the input manager offers no
  # method on AI analysis alone.
  class AutoTagRunPolicy < ApplicationPolicy
    def create?
      active? && auto_tagging_activated? && can_moderate?
    end

    def show?
      active? && can_moderate?
    end

    private

    def auto_tagging_activated?
      config = AppConfiguration.instance
      config.feature_activated?('analysis') && config.feature_activated?('advanced_autotagging')
    end

    def can_moderate?
      project = record.phase&.project
      !!project && ::UserRoleService.new.can_moderate_project?(project, user)
    end
  end
end
