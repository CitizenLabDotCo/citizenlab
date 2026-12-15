# frozen_string_literal: true

module Analysis
  # The auto-insights of a phase's Insights. The record is the phase. They
  # count what groups of people did with the ideas, so only those who manage
  # the project see them, and only where the plan has auto-insights.
  class PhaseAutoInsightsPolicy < ApplicationPolicy
    def show?
      active? && auto_insights_activated? && can_moderate?
    end

    def heatmap?
      show?
    end

    private

    def auto_insights_activated?
      config = AppConfiguration.instance
      config.feature_activated?('analysis') && config.feature_activated?('auto_insights')
    end

    def can_moderate?
      project = record&.project
      !!project && ::UserRoleService.new.can_moderate_project?(project, user)
    end
  end
end
