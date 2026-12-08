# frozen_string_literal: true

module Analysis
  # Questions to AI about the inputs of a phase, and the chats they are asked
  # in, from the input manager.
  # The record is the phase. Answers quote the inputs, so only those who
  # manage the project read them, and only where AI questions are on.
  class PhaseQuestionPolicy < ApplicationPolicy
    def self.ai_questions_on?
      configuration = AppConfiguration.instance
      configuration.feature_activated?('analysis') && configuration.feature_activated?('ask_a_question')
    end

    def index?
      active? && self.class.ai_questions_on? && can_moderate?
    end

    def show?
      index?
    end

    def create?
      index?
    end

    def update?
      index?
    end

    def regenerate?
      index?
    end

    def pre_check?
      index?
    end

    private

    def can_moderate?
      project = record&.project
      !!project && ::UserRoleService.new.can_moderate_project?(project, user)
    end
  end
end
