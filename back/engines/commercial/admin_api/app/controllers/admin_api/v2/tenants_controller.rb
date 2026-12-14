# frozen_string_literal: true

module AdminApi
  module V2
    # The tenant of the token. A linked service uses it as the handshake of
    # its link. The answer has only these fields and a boolean per feature:
    # tenant settings hold customer secrets.
    class TenantsController < BaseController
      before_action { verify_tenant_in_path(params[:id]) }

      # GET /admin_api/v2/tenants/:id
      def show
        configuration = AppConfiguration.instance
        render json: {
          tenant: {
            id: tenant.id,
            host: tenant.host,
            name: tenant.name,
            locales: configuration.settings('core', 'locales'),
            lifecycle_stage: configuration.settings('core', 'lifecycle_stage'),
            features: features(configuration.settings)
          }
        }
      end

      private

      # Feature name => active or not. `== true` makes sure that only true or
      # false leaves this method: settings hold customer secrets.
      def features(settings)
        settings.each_with_object({}) do |(name, feature), result|
          next unless feature.is_a?(Hash) && feature.key?('allowed') && feature.key?('enabled')

          result[name] = feature['allowed'] == true && feature['enabled'] == true
        end
      end
    end
  end
end
