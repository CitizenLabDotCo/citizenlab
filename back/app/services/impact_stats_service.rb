# frozen_string_literal: true

# The figures the Impact stats widget and the HTML block variables show to any visitor.
# FIGURES is the full list of what may be shown: only counts, and only over the projects
# any visitor may see, so adding a figure here makes it public on every platform that has
# not switched impact_stats off (it is on by default).
#
# A scope is the whole platform, or one project, folder or space. The cached answers of a
# scope serve every caller, so the service takes no user. A project or folder a visitor
# may not see is not found, whoever asks. Participants are counted as on the project
# description page (ParticipantsService), which includes admins and moderators whatever
# the statistics setting says.
#
# An answer is fresh for five minutes and kept for a day. When it is older than five
# minutes, one request recalculates it, and any request arriving meanwhile gets the old
# answer at once, marked as refreshing. If the refresh fails, the request that ran it
# gets the old answer too. Only a request that finds no answer at all waits for the
# calculation with nothing to serve.
class ImpactStatsService
  SCOPE_TYPES = %w[platform project folder space].freeze

  # What one answer is for. A project counts itself whether listed or not, so it always
  # has include_unlisted.
  Target = Struct.new(:type, :record, :include_unlisted)
  private_constant :Target

  FRESH_FOR = 5.minutes
  KEPT_FOR = 1.day
  # How long one request holds the refresh. If its calculation fails, the next request
  # after this retries.
  REFRESH_CLAIM_FOR = 30.seconds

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

  # An unknown scope_type raises rather than falling back to the platform, so a bad one is
  # never answered with platform totals. For a folder, a space or the platform, only a
  # real true counts the link-only projects: the value picks the cache key, and any other
  # value must not store the larger total under the default key.
  #
  # The scope is looked up on every call, before the cache is read, so one that a visitor
  # can no longer see is not found at once, even with an answer saved.
  #
  # Returns the figures, when they were calculated, and whether another request is
  # refreshing them. Refreshing is not stored: it describes this answer, not the saved one.
  def answer(scope_type:, scope_id: nil, include_unlisted: false)
    raise ArgumentError, "Unknown scope_type: #{scope_type.inspect}" unless SCOPE_TYPES.include?(scope_type)

    include_unlisted = include_unlisted == true || scope_type == 'project'
    target = Target.new(scope_type, find_scope(scope_type, scope_id), include_unlisted)
    saved = Rails.cache.read(cache_key('saved', target))
    return saved.merge(refreshing: false) if saved && saved[:calculated_at] > FRESH_FOR.ago
    return saved.merge(refreshing: true) if saved && !claim_refresh(target)

    # Taken before calculating, as the queries read the data from that moment on.
    calculated_at = Time.current
    begin
      figures = calculate(target)
    rescue StandardError => e
      raise unless saved

      # The old answer is still worth showing. The claim holds back other requests until
      # it runs out, then one of them tries again.
      ErrorReporter.report(e)
      return saved.merge(refreshing: false)
    end
    answer = { figures: figures, calculated_at: calculated_at }
    Rails.cache.write(cache_key('saved', target), answer, expires_in: KEPT_FOR)
    answer.merge(refreshing: false)
  end

  private

  # The tenant id keeps platforms apart where the cache store does not (development).
  # The ids come from records found, never from the request, so a caller cannot add keys.
  def cache_key(kind, target)
    projects = target.include_unlisted ? 'all' : 'listed'
    scope = [target.type, target.record&.id].compact.join('/')
    "impact_stats/#{kind}/#{AppConfiguration.instance.id}/#{scope}/#{projects}"
  end

  # Only one request may refresh an old answer: unless_exist makes the write fail while
  # another request holds the claim (an atomic add on memcached).
  def claim_refresh(target)
    Rails.cache.write(cache_key('refreshing', target), true, unless_exist: true, expires_in: REFRESH_CLAIM_FOR)
  end

  def calculate(target)
    projects = projects(target)
    FIGURES.index_with { |figure| send(figure, projects) }
  end

  # Raises ActiveRecord::RecordNotFound for a project or folder a visitor may not see and
  # for a scope that does not exist, so the two get the same answer. A missing id is an
  # unknown one. Only a single id: find_by with an array would match any of them. Raised
  # bare, as the 404 body is the error's message, which find would fill with the id and
  # the visibility query. The project lookup drops the policy scope's preload, which it
  # does not use.
  #
  # A space has no visibility of its own: any space id is found, and its figures count its
  # visible projects, which a custom page can already list. So it does not go through
  # SpacePolicy, which is for the people who manage spaces. The spaces feature is checked
  # on the platform, not per user, as the answer is the same whoever asks.
  def find_scope(scope_type, scope_id)
    return if scope_type == 'platform'
    raise ActiveRecord::RecordNotFound unless scope_id.is_a?(String)

    record =
      case scope_type
      when 'project' then visible_projects.except(:includes).find_by(id: scope_id)
      when 'folder' then ProjectFolders::FolderPolicy::Scope.new(nil, ProjectFolders::Folder).resolve.find_by(id: scope_id)
      when 'space' then Space.find_by(id: scope_id) if AppConfiguration.instance.feature_activated_on_platform?('spaces')
      else raise ArgumentError, "Unknown scope_type: #{scope_type.inspect}"
      end
    record || raise(ActiveRecord::RecordNotFound)
  end

  # Link-only projects (unlisted, or published inside a draft folder) open for anyone
  # with the link but are in no public list. They are left out unless asked for, so by
  # default the totals match what a visitor can find by browsing. A folder a visitor may
  # see is not a draft, so for a folder only the unlisted ones drop out.
  #
  # A project's space matches its folder's, so a space counts the projects in its folders.
  def projects(target)
    projects = visible_projects
    unless target.include_unlisted
      projects = ProjectsListedScopeService.new.remove_unlisted_projects(projects.not_in_draft_folder)
    end

    case target.type
    when 'platform' then projects
    when 'project' then projects.where(id: target.record)
    when 'folder' then projects.where(id: target.record.projects.select(:id))
    when 'space' then projects.where(space_id: target.record)
    else raise ArgumentError, "Unknown scope_type: #{target.type.inspect}"
    end
  end

  # What a visitor with no account and no preview link may see. Never built from the
  # caller's policy scope: a preview cookie would put a draft project into the answer
  # every visitor gets, and would let a caller find a scope no visitor may see.
  def visible_projects
    ProjectPolicy::Scope.new(nil, Project).resolve.not_hidden
  end

  def participants(projects)
    ParticipantsService.new.distinct_participants_count(projects)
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

  # Published comments, from the project's counter.
  def comments(projects)
    Project.where(id: projects).sum(:comments_count)
  end

  # Only phases that have ended: visitors see a phase's vote total once it is over, so
  # this must not show a running total.
  #
  # A budgeting phase counts picks (ideas in submitted baskets), as its idea results do:
  # its own votes_count is the money allocated.
  def online_votes(projects)
    ended = Phase.where(project: projects, end_at: ..Time.zone.now)
    budgeting = ended.where(voting_method: 'budgeting')

    ended.where.not(id: budgeting).sum(:votes_count) + IdeasPhase.where(phase: budgeting).sum(:baskets_count)
  end

  # All phases: votes entered by hand are already public while a phase runs. Summed per
  # idea, not per phase: the amount is stored on the idea, so an idea in two voting
  # phases is in both phases' manual_votes_count.
  def offline_votes(projects)
    voting_phases = Phase.where(project: projects, participation_method: 'voting')
    published_inputs(projects).where(id: IdeasPhase.where(phase: voting_phases).select(:idea_id)).sum(:manual_votes_amount)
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
  # last phase has ended or the last phase has a visible report.
  #
  # The finder is not called because it always drops projects in draft folders, which
  # the set may hold. A spec keeps the two in step.
  def finished_projects(projects)
    candidates = ProjectsFinderService.joins_last_phases_with_reports(Project.where(id: projects))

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
