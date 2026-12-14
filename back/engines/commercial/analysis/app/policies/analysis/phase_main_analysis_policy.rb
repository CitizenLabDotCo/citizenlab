# frozen_string_literal: true

module Analysis
  # The main analysis of a phase (see MainAnalysisFinder) and its auto tags,
  # from the input manager. The record is the phase. As for an analysis (see
  # AnalysisPolicy), only those who manage the project see them.
  class PhaseMainAnalysisPolicy < ApplicationPolicy
    def show?
      active? && can_moderate?
    end

    def create?
      show?
    end

    private

    def can_moderate?
      project = record&.project
      !!project && ::UserRoleService.new.can_moderate_project?(project, user)
    end
  end
end
