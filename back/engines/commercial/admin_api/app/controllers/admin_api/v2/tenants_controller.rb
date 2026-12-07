# frozen_string_literal: true

module AdminApi
  module V2
    # The tenant of the token, in a limited form. A linked service uses it as
    # the handshake of its link: a good answer proves that the token passed
    # the registry and the tenant rule.
    #
    # The answer has no settings. The settings of a tenant hold secrets of the
    # customer (client secrets of sign-in methods, API keys), so this
    # controller must never use AdminApi::TenantSerializer of the routes with
    # no version.
    class TenantsController < BaseController
      # GET /admin_api/v2/tenants/:id
      def show
        # The id in the path must be the tenant of the token. The answer is
        # the same as for a tenant with no link.
        unless params[:id] == tenant.id
          return refuse(:forbidden, 'tenant_not_linked', 'the tenant id in the path is not the tenant of the token')
        end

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

      # Feature name => true when the feature is allowed and enabled. A feature
      # is a top-level key of the settings that has `allowed` and `enabled`.
      # Only true or false leaves this method, never the value of a setting.
      def features(settings)
        settings.each_with_object({}) do |(name, feature), result|
          next unless feature.is_a?(Hash) && feature.key?('allowed') && feature.key?('enabled')

          result[name] = feature['allowed'] == true && feature['enabled'] == true
        end
      end
    end
  end
end
