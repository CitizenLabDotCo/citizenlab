# frozen_string_literal: true

module Analysis
  module Patches
    module SideFxAppConfigurationService
      def after_update(app_config, current_user = nil)
        super
        PlatformTagMoveJob.perform_later if backoffice_redesign_turned_on?(app_config)
      end

      private

      def backoffice_redesign_turned_on?(app_config)
        return false if !app_config.settings_previously_changed?

        was, now = app_config.settings_previous_change.map do |settings|
          feature = settings&.dig('project_backoffice_redesign') || {}
          feature.values_at('enabled', 'allowed').all?
        end
        !was && now
      end
    end
  end
end
