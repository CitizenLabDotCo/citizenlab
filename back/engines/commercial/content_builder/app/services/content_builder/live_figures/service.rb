# frozen_string_literal: true

module ContentBuilder
  module LiveFigures
    # The live figures themed widgets show to any visitor. FIGURES is the full list of
    # what may be shown: only counts, and only over ProjectSet, so adding a figure here
    # makes it public on every platform with themed widgets on.
    #
    # Answers are cached for a day, as the widgets say "refreshed daily".
    class Service
      FIGURES = {
        participants: Figures::Participants,
        ideas: Figures::Ideas,
        proposals: Figures::Proposals,
        survey_responses: Figures::SurveyResponses,
        comments: Figures::Comments,
        online_votes: Figures::OnlineVotes,
        offline_votes: Figures::OfflineVotes,
        events_held: Figures::EventsHeld,
        event_registrations: Figures::EventRegistrations,
        projects_open: Figures::ProjectsOpen,
        projects_finished: Figures::ProjectsFinished,
        inputs_by_status: Figures::InputsByStatus,
        inputs_with_official_response: Figures::InputsWithOfficialResponse
      }.freeze

      def initialize(include_unlisted: false)
        @include_unlisted = include_unlisted
      end

      def platform
        Rails.cache.fetch(cache_key('platform'), expires_in: 1.day, race_condition_ttl: 30.seconds) do
          count(ProjectSet.for_platform(include_unlisted: @include_unlisted))
        end
      end

      private

      def count(projects)
        FIGURES.transform_values { |figure| figure.call(projects) }
      end

      # The tenant id keeps platforms apart where the cache store does not (development).
      def cache_key(scope)
        projects = @include_unlisted ? 'all' : 'listed'
        "live_figures/#{AppConfiguration.instance.id}/#{scope}/#{projects}"
      end
    end
  end
end
