# frozen_string_literal: true

module ContentBuilder
  module LiveFigures
    # The projects whose activity the live figures count. Every figure counts inside this
    # set, so no figure decides on its own what the public may see.
    #
    # One cached answer serves every visitor, so the set is what a visitor with no account
    # and no preview link may see. It is never built from the caller's policy scope: a
    # preview cookie would put a draft project into the answer every visitor gets.
    module ProjectSet
      # Link-only projects (unlisted, or published inside a draft folder) open for anyone
      # with the link but are in no public list. They are left out unless asked for, so
      # by default the totals match what a visitor can find by browsing.
      def self.for_platform(include_unlisted: false)
        projects = ::ProjectPolicy::Scope.new(nil, Project).resolve.not_hidden
        return projects if include_unlisted

        ProjectsListedScopeService.new.remove_unlisted_projects(projects.not_in_draft_folder)
      end
    end
  end
end
