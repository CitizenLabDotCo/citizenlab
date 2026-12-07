# frozen_string_literal: true

module AdminApi
  module V2
    # The base of each controller of `/admin_api/v2`.
    #
    # `v2` is as the routes with no version, with a signed token that expires.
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
    # 4. The tenant rule.                                    403 tenant_not_linked
    #
    # An answer never says why a call is refused. The log has the reason.
    #
    # A caller in the registry can call each route. There are no scopes and
    # there is no rule per caller. They come back together, when `v2` gets a
    # route that not each caller may use.
    #
    # The tenant comes only from the claim `tenant` of the verified token. No
    # parameter and no header can select a tenant. A route with a tenant id in
    # its path must compare it with the tenant of the token
    # (see TenantsController).
    class BaseController < ActionController::API
      ACTIVITY_CHANNEL = 'admin_api'

      before_action :no_store
      before_action :set_activity_channel
      before_action :verify_service_token
      around_action :switch_to_tenant_of_token

      rescue_from ActiveRecord::RecordNotFound do
        render_error :not_found, 'not_found'
      end

      private

      attr_reader :service_token, :tenant

      # Steps 1 to 3.
      def verify_service_token
        verifier = ServiceTokens::Verifier.new(
          registry: ServiceTokens::Registry.current,
          audience: ServiceTokens::AUDIENCE
        )
        @service_token = verifier.verify(bearer_token)
      rescue ServiceTokens::Verifier::InvalidToken => e
        refuse :unauthorized, 'invalid_token', e.reason, jti: e.jti
      end

      def bearer_token
        request.authorization.to_s[/\ABearer (\S+)\z/, 1]
      end

      # Step 4, the tenant rule. The action runs in the tenant of the token.
      #
      # The rule is fixed and has no configuration:
      #
      # - The claim `tenant` is required. It must be a tenant that exists.
      # - When the token has a `sub` (the tenant on the side of the caller),
      #   the feature `compass` of the tenant must be active and its
      #   `tenant_host` must be equal to `sub`.
      # - When the token has no `sub`, there is no link check.
      #
      # The rule catches a wrong link (for example a wrong tenant id in the
      # link data) and a fault in the caller (a call of one of its tenants for
      # a platform of another customer). It does not catch a caller that leaves
      # `sub` out: each caller in the registry is trusted to send `sub` when it
      # calls for one of its tenants, so the rule does not stop a stolen key.
      # A rule per caller comes back together with scopes.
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
        return deny_tenant('the token has no claim `tenant`') unless tenant_id.is_a?(String) && tenant_id.present?

        found = Tenant.not_deleted.find_by(id: tenant_id)
        return deny_tenant('unknown tenant') unless found
        return deny_tenant('the tenant does not name the `sub` of the token') if service_token.subject? && !linked?(found)

        found
      rescue Apartment::TenantNotFound, ActiveRecord::RecordNotFound
        deny_tenant('the tenant has no schema or no configuration')
      end

      # The link data of the tenant: the feature `compass` is active, and its
      # setting `tenant_host` names the tenant on the side of the caller. An
      # empty `sub` is never equal to a link.
      def linked?(candidate)
        subject = service_token.subject
        link = candidate.configuration.settings('compass')

        subject.is_a?(String) && subject.present? &&
          link.is_a?(Hash) &&
          link['allowed'] == true && link['enabled'] == true &&
          link['tenant_host'] == subject
      end

      def deny_tenant(reason)
        @tenant_refusal = reason
        nil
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
