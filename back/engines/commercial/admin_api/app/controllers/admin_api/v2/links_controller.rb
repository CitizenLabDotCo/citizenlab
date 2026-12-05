# frozen_string_literal: true

module AdminApi
  module V2
    # The link handshake. The linked service asks who the tenant of its token
    # is, and what that tenant can do. A good answer proves the link: the token
    # passed the registry, and the tenant names the caller in its link data.
    class LinksController < BaseController
      scope :link, only: :show

      # The participation methods that each tenant can use.
      UNGATED_METHODS = %w[ideation information native_survey proposals volunteering voting].freeze

      # Participation method => the feature that the tenant needs for it.
      GATED_METHODS = {
        'common_ground' => 'common_ground',
        'document_annotation' => 'konveio_document_annotation',
        'poll' => 'polls',
        'survey' => 'surveys'
      }.freeze

      # Methods that a caller can never use for a phase. The community monitor
      # has its own hidden project.
      EXCLUDED_METHODS = %w[community_monitor_survey].freeze

      # GET /admin_api/v2/link
      def show
        render json: {
          tenant: {
            id: tenant.id,
            host: tenant.host,
            name: tenant.name,
            locales: configuration.settings('core', 'locales'),
            lifecycle_stage: configuration.settings('core', 'lifecycle_stage')
          },
          features: {
            community_monitor: feature_active?('community_monitor')
          },
          participation_methods: participation_methods
        }
      end

      private

      def configuration
        @configuration ||= AppConfiguration.instance
      end

      def feature_active?(feature)
        configuration.feature_activated_on_platform?(feature) == true
      end

      def participation_methods
        gated = GATED_METHODS.select { |_method, feature| feature_active?(feature) }.keys
        (UNGATED_METHODS + gated).sort & Phase::PARTICIPATION_METHODS
      end
    end
  end
end
