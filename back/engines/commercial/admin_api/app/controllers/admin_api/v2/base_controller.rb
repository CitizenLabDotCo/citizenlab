# frozen_string_literal: true

module AdminApi
  module V2
    # The base of each controller of `/admin_api/v2`.
    #
    # A caller is another Go Vocal service. It sends a service token: a signed
    # JWT with a short life (see AdminApi::ServiceTokens). The static token of
    # the routes with no version does not work here, and this controller does
    # not inherit from AdminApiController on purpose.
    #
    # The check has a fixed order. The first failure ends it.
    #
    # 1. Parse the token. Check `alg` and `typ`.           \
    # 2. Find the caller and its key. Verify the signature. > 401 invalid_token
    # 3. Check `aud`, `exp` and `iat`.                     /
    # 4. The caller must have the scope of the action.       403 scope_missing
    # 5. The tenant rule of the caller,                      403 tenant_not_linked
    #    then its actor rule.                                403 actor_required
    #
    # An answer never says why a call is refused. The log has the reason.
    #
    # The tenant comes only from the claim `tenant` of the verified token. No
    # parameter and no header can select a tenant.
    #
    # Each action must declare its scope:
    #
    #   class LinksController < BaseController
    #     scope :link, only: :show
    #   end
    class BaseController < ActionController::API
      ACTIVITY_CHANNEL = 'admin_api'

      # Class level only: a public instance method of a controller is an action.
      class_attribute :action_scopes, instance_accessor: false, instance_predicate: false, default: {}.freeze

      # Declares the scope that a caller needs for the given actions.
      def self.scope(name, only:)
        scopes = Array(only).to_h { |action| [action.to_s, name.to_s] }
        self.action_scopes = action_scopes.merge(scopes).freeze
      end

      before_action :no_store
      before_action :set_activity_channel
      before_action :verify_service_token
      before_action :require_scope
      around_action :switch_to_tenant_of_token
      before_action :require_actor

      rescue_from ActiveRecord::RecordNotFound do
        render_error :not_found, 'not_found'
      end

      private

      attr_reader :service_token, :tenant

      # Steps 1 to 3.
      def verify_service_token
        verifier = ServiceTokens::Verifier.new(
          registry: ServiceTokens::Registry.current,
          own_name: ServiceTokens.own_name
        )
        @service_token = verifier.verify(bearer_token)
      rescue ServiceTokens::Verifier::InvalidToken => e
        refuse :unauthorized, 'invalid_token', e.reason, jti: e.jti
      end

      def bearer_token
        request.authorization.to_s[/\ABearer (\S+)\z/, 1]
      end

      # Step 4.
      def require_scope
        scope = self.class.action_scopes[action_name]
        return if scope && service_token.caller.scope?(scope)

        refuse :forbidden, 'scope_missing', "the caller has no scope #{scope.inspect} for #{self.class.name}##{action_name}"
      end

      # Step 5, the tenant rule. The action runs in the tenant of the token.
      #
      # Each action of `v2` runs in a tenant, so each caller needs the claim
      # `tenant`, also a caller with the rule `any`.
      def switch_to_tenant_of_token(&)
        @tenant = tenant_of_token
        return refuse(:forbidden, 'tenant_not_linked', @tenant_refusal) unless @tenant

        @tenant.switch(&)
      end

      # @return [Tenant, nil] nil when the tenant rule refuses the call. An
      #   unknown tenant and a tenant with no link get the same answer, so the
      #   answer does not show which tenants exist.
      def tenant_of_token
        tenant_id = service_token.tenant_id
        linked_only = service_token.caller.linked_tenants_only?
        return deny_tenant('the token has no claim `tenant`') unless tenant_id.is_a?(String) && tenant_id.present?
        return deny_tenant('the token has no claim `sub`') if linked_only && service_token.subject.blank?

        found = Tenant.not_deleted.find_by(id: tenant_id)
        return deny_tenant('unknown tenant') unless found
        return deny_tenant('the tenant does not name this caller and this `sub`') if linked_only && !linked?(found)

        found
      rescue Apartment::TenantNotFound, ActiveRecord::RecordNotFound
        deny_tenant('the tenant has no schema or no configuration')
      end

      # The link data of the tenant: the feature `compass` is active, and its
      # settings name the caller and the tenant on the side of the caller.
      def linked?(candidate)
        link = candidate.configuration.settings('compass')

        link.is_a?(Hash) &&
          link['allowed'] == true && link['enabled'] == true &&
          link['caller'] == service_token.issuer &&
          link['tenant_host'] == service_token.subject
      end

      def deny_tenant(reason)
        @tenant_refusal = reason
        nil
      end

      # Step 5, the actor rule.
      def require_actor
        return unless service_token.caller.actor_required?

        actor = service_token.actor
        return if actor.is_a?(Hash) && actor['type'] == 'user' && actor['email'].is_a?(String) && actor['email'].present?

        refuse :forbidden, 'actor_required', 'the token names no user as actor'
      end

      # Activities of this request get the channel `admin_api` (LogActivityJob
      # reads it). Rails resets `Current` after the request.
      def set_activity_channel
        Current.activity_channel = ACTIVITY_CHANNEL
      end

      # The answer of a refused call has a code and nothing else. The reason and
      # the `jti` go to the log. Before step 3 passes, the claims are not
      # verified: `inspect` keeps them on one line.
      def refuse(status, code, reason, jti: service_token&.jti)
        caller_name = service_token&.issuer
        Rails.logger.warn(
          "[admin_api v2] refused: code=#{code} reason=#{reason.inspect} " \
          "caller=#{caller_name.inspect} jti=#{jti.to_s.first(100).inspect} " \
          "path=#{request.path.inspect}"
        )
        render_error status, code
      end

      # The error form of the admin API: { "error": { "code": ... } }, with
      # `message` and `details` when the caller can use them.
      def render_error(status, code, message: nil, details: nil)
        render json: { error: { code: code, message: message, details: details }.compact }, status: status
      end

      # Used by the semantic logger: these values are in the log line of the request.
      def append_info_to_payload(payload)
        super
        payload[:tenant_id] = tenant&.id
        payload[:tenant_host] = tenant&.host
        payload[:request_id] = request.request_id
        payload[:service_caller] = service_token&.issuer
        payload[:service_subject] = service_token&.subject
        payload[:service_token_jti] = service_token&.jti
      end
    end
  end
end
