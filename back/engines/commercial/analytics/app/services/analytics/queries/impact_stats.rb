# frozen_string_literal: true

module Analytics
  # The figures the Impact stats widget shows to any visitor. FIGURES is the full list of
  # what may be shown: only counts, and only over the projects any visitor may see, so
  # adding a figure here makes it public on every platform with themed widgets on.
  #
  # One cached answer serves every caller, so nothing about the caller may shape it: the
  # current user is never read, and the setting that leaves admins and moderators out of
  # statistics is ignored, as it is for the participants count on the project page.
  #
  # Answers are cached for a day, so a figure can be up to a day old.
  class Queries::ImpactStats < Queries::Base
    SCOPE_TYPES = %w[platform].freeze

    FIGURES = %i[
      participants
      ideas
      proposals
      survey_responses
      comments
      online_votes
      offline_votes
      events_held
      event_registrations
      projects_open
      projects_finished
      inputs_by_status
      inputs_with_official_response
    ].freeze

    # The last phase of each project, and the report on it, for projects_finished.
    LAST_PHASE_AND_REPORT = <<~SQL.squish
      LEFT JOIN LATERAL (
        SELECT phases.id AS last_phase_id, phases.end_at AS last_phase_end_at
        FROM phases
        WHERE phases.project_id = projects.id
        ORDER BY phases.end_at DESC
        LIMIT 1
      ) AS last_phases ON true
      LEFT JOIN report_builder_reports AS reports ON reports.phase_id = last_phases.last_phase_id
    SQL

    # Props arrive as strings from the query string, so only "true" (or true) counts the
    # link-only projects. An unknown scope raises rather than falling back to the
    # platform, as a report can call this with no controller in front.
    def run_query(scope_type: nil, include_unlisted: nil, **_other_props)
      raise ArgumentError, "Unknown scope_type: #{scope_type.inspect}" unless SCOPE_TYPES.include?(scope_type)

      include_unlisted = include_unlisted.to_s == 'true'
      Rails.cache.fetch(cache_key(scope_type, include_unlisted), expires_in: 1.day, race_condition_ttl: 30.seconds) do
        projects = projects(include_unlisted)
        FIGURES.index_with { |figure| send(figure, projects) }
      end
    end

    private

    # The tenant id keeps platforms apart where the cache store does not (development).
    def cache_key(scope_type, include_unlisted)
      projects = include_unlisted ? 'all' : 'listed'
      "impact_stats/#{AppConfiguration.instance.id}/#{scope_type}/#{projects}"
    end

    # What a visitor with no account and no preview link may see. Never built from the
    # caller's policy scope: a preview cookie would put a draft project into the answer
    # every visitor gets.
    #
    # Link-only projects (unlisted, or published inside a draft folder) open for anyone
    # with the link but are in no public list. They are left out unless asked for, so by
    # default the totals match what a visitor can find by browsing.
    def projects(include_unlisted)
      projects = ::ProjectPolicy::Scope.new(nil, Project).resolve.not_hidden
      return projects if include_unlisted

      ProjectsListedScopeService.new.remove_unlisted_projects(projects.not_in_draft_folder)
    end

    def participants(projects)
      ParticipantsService.new.projects_participants_count(projects)
    end

    def ideas(projects)
      ideas_relation(projects).count
    end

    def proposals(projects)
      published_inputs(projects).supports_proposal.count
    end

    def survey_responses(projects)
      published_inputs(projects).supports_survey.count
    end

    # Published comments, from the counter the project page shows.
    def comments(projects)
      Project.where(id: projects).sum(:comments_count)
    end

    # Only phases that have ended: visitors see a phase's vote total once it is over, so
    # this must not show a running total.
    def online_votes(projects)
      Phase.where(project: projects, end_at: ..Time.zone.now).sum(:votes_count)
    end

    # All phases: votes entered by hand are already public while a phase runs.
    def offline_votes(projects)
      Phase.where(project: projects).sum(:manual_votes_count)
    end

    def events_held(projects)
      Event.where(project: projects, end_at: ..Time.zone.now).count
    end

    def event_registrations(projects)
      Event.where(project: projects).sum(:attendees_count)
    end

    # Published projects that are not finished, so open and finished never overlap.
    # Published follows scheduled publication changes.
    def projects_open(projects)
      Project
        .where(id: projects)
        .where(admin_publication: AdminPublication.published)
        .where.not(id: finished_projects(projects).select(:id))
        .count
    end

    def projects_finished(projects)
      finished_projects(projects).distinct.count(:id)
    end

    # Keyed by status code, not by the platform's own status names, so a widget can ask
    # for the same status on any platform. All custom statuses share the code "custom".
    def inputs_by_status(projects)
      ideas_and_proposals(projects).joins(:idea_status).group('idea_statuses.code').count
    end

    def inputs_with_official_response(projects)
      ideas_and_proposals(projects).where('ideas.official_feedbacks_count > 0').count
    end

    # Uses the definition of the "finished projects" lists visitors see
    # (ProjectsFinderService#finished_or_archived): archived, or published and either the
    # last phase has ended or the last phase has a visible report. Either way the project
    # needs at least one phase.
    #
    # The finder is not called because it always drops projects in draft folders, which
    # the set may hold. A spec keeps the two in step.
    def finished_projects(projects)
      candidates = Project.where(id: projects).where(id: Phase.select(:project_id)).joins(LAST_PHASE_AND_REPORT)

      published = candidates
        .where(admin_publication: AdminPublication.published)
        .where(<<~SQL.squish, Time.zone.now)
          last_phases.last_phase_end_at <= ? OR (reports.id IS NOT NULL AND reports.visible = true)
        SQL
      archived = candidates.where(admin_publication: AdminPublication.archived)

      published.or(archived)
    end

    def published_inputs(projects)
      Idea.published.where(project: projects)
    end

    # Ideation inputs and voting options have no creation phase. Common Ground inputs have
    # one, but are public statements like ideas, so they count here too.
    def ideas_relation(projects)
      inputs = published_inputs(projects)
      inputs.supports_idea.or(inputs.where(creation_phase: Phase.where(participation_method: 'common_ground')))
    end

    # The inputs that carry a status and can get an official response.
    def ideas_and_proposals(projects)
      ideas_relation(projects).or(published_inputs(projects).supports_proposal)
    end
  end
end
