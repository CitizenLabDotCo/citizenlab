# frozen_string_literal: true

module ReportBuilder
  class ReportPolicy < ::ApplicationPolicy
    class Scope < ApplicationPolicy::Scope
      def resolve
        raise Pundit::NotAuthorizedError unless user&.active?

        if user.admin?
          @scope.all
        elsif user.moderator?
          @scope.where(owner: user)
        else
          raise Pundit::NotAuthorizedError
        end
      end
    end

    def show?
      return false unless active?

      if admin?
        true
      elsif user.moderator?
        if record.phase?
          policy_for(record.phase).active_moderator?
        elsif record.project?
          policy_for(record.project).active_moderator?
        else
          record.owner == user
        end
      else
        false
      end
    end

    def layout?
      if admin?
        true
      elsif user.present? && user.moderator?
        if record.phase?
          if policy_for(record.phase).show?
            record.public? || (policy_for(record.phase).active_moderator? && access_to_data?)
          else
            false
          end
        elsif record.project?
          policy_for(record.project).active_moderator? && access_to_data?
        else
          record.owner == user && access_to_data?
        end
      else
        phase_public_and_accessible?
      end
    end

    def write?
      return false unless active?

      if admin?
        true
      elsif user.moderator?
        if record.phase?
          policy_for(record.phase).update? && access_to_data?
        elsif record.project?
          policy_for(record.project).update? && access_to_data?
        else
          record.owner == user && access_to_data?
        end
      else
        false
      end
    end

    alias create? write?
    alias copy? write?
    alias update? write?
    alias destroy? write?
    # The version history names the people who changed the report.
    alias edits? write?

    # Composing the report with an LLM. Everything write? requires, plus the feature
    # flag and a project to report on: the composer only knows how to write about a
    # project, so a report tied to neither a project nor a phase has no subject.
    #
    # Nothing more than that, because a run reads the reported project's rows only,
    # which is what whoever may edit the report may already see.
    def generate?
      AppConfiguration.instance.feature_activated?('llm_reporting') &&
        record.reported_project.present? &&
        write?
    end

    # Reading the chat, asking it for a change and stopping a run are the same
    # privilege as generating: all of them are the LLM writing this report.
    alias chat? generate?
    alias chat_turn? generate?
    alias cancel_generation? generate?

    def access_to_data?
      ReportBuilder::Permissions::ReportPermissionsService.new.editing_disabled_reason_for_report(record, user).blank?
    end

    def phase_public_and_accessible?
      record.public? && policy_for(record.phase).show?
    end
  end
end
