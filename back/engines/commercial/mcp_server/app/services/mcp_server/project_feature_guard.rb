# frozen_string_literal: true

# Call-time handling of project settings that depend on a platform feature.
# Like the web API (see ProjectPolicy), a setting is ignored while its feature
# is off, rather than rejected, so tool definitions stay tenant-agnostic.
# Included by the create_project and update_project runners.
module McpServer::ProjectFeatureGuard
  # Tracking settings and the feature each needs.
  TRACKING_SETTINGS = {
    track_participation_location: 'participation_location_tracking',
    track_participation_device: 'participation_device_tracking'
  }.freeze

  private

  def without_inactive_tracking_settings(params)
    inactive = TRACKING_SETTINGS.reject { |_, feature| AppConfiguration.instance.feature_activated?(feature) }
    params.except(*inactive.keys)
  end
end
