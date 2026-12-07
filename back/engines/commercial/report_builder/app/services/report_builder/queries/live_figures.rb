# frozen_string_literal: true

module ReportBuilder
  # The live figures themed widgets show to any visitor. FIGURES is the full list of what
  # may be shown: only counts, and only over LiveFigures::ProjectSet, so adding a figure
  # here makes it public on every platform with themed widgets on.
  #
  # One cached answer serves every caller, so nothing about the caller may shape it: the
  # current user is never read, and the setting that leaves admins and moderators out of
  # statistics is ignored, as it is for the participants count on the project page.
  #
  # Answers are cached for a day, so a figure can be up to a day old.
  class Queries::LiveFigures < ReportBuilder::Queries::Base
    SCOPE_TYPES = %w[platform].freeze

    FIGURES = {
      participants: ReportBuilder::LiveFigures::Figures::Participants,
      ideas: ReportBuilder::LiveFigures::Figures::Ideas,
      proposals: ReportBuilder::LiveFigures::Figures::Proposals,
      survey_responses: ReportBuilder::LiveFigures::Figures::SurveyResponses,
      comments: ReportBuilder::LiveFigures::Figures::Comments,
      online_votes: ReportBuilder::LiveFigures::Figures::OnlineVotes,
      offline_votes: ReportBuilder::LiveFigures::Figures::OfflineVotes,
      events_held: ReportBuilder::LiveFigures::Figures::EventsHeld,
      event_registrations: ReportBuilder::LiveFigures::Figures::EventRegistrations,
      projects_open: ReportBuilder::LiveFigures::Figures::ProjectsOpen,
      projects_finished: ReportBuilder::LiveFigures::Figures::ProjectsFinished,
      inputs_by_status: ReportBuilder::LiveFigures::Figures::InputsByStatus,
      inputs_with_official_response: ReportBuilder::LiveFigures::Figures::InputsWithOfficialResponse
    }.freeze

    # Props arrive as strings from the query string, so only "true" (or true) counts the
    # link-only projects. An unknown scope raises rather than falling back to the
    # platform, as a report can call this with no controller in front.
    def run_query(scope_type: nil, include_unlisted: nil, **_other_props)
      raise ArgumentError, "Unknown scope_type: #{scope_type.inspect}" unless SCOPE_TYPES.include?(scope_type)

      include_unlisted = include_unlisted.to_s == 'true'
      Rails.cache.fetch(cache_key(scope_type, include_unlisted), expires_in: 1.day, race_condition_ttl: 30.seconds) do
        projects = ReportBuilder::LiveFigures::ProjectSet.for_platform(include_unlisted: include_unlisted)
        FIGURES.transform_values { |figure| figure.call(projects) }
      end
    end

    private

    # The tenant id keeps platforms apart where the cache store does not (development).
    def cache_key(scope_type, include_unlisted)
      projects = include_unlisted ? 'all' : 'listed'
      "live_figures/#{AppConfiguration.instance.id}/#{scope_type}/#{projects}"
    end
  end
end
