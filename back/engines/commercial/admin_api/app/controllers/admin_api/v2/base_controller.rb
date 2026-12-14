# frozen_string_literal: true

module AdminApi
  module V2
    # The base of each controller of `/admin_api/v2`: the routes for internal Go
    # Vocal services. Each call needs a service token (see
    # AdminApi::ServiceTokens) and runs in the tenant of that token.
    #
    # The claim `tenant` of the verified token switches to that tenant.
    class BaseController < ActionController::API
      ACTIVITY_CHANNEL = 'admin_api'

      # Kind of caller (its name before the first `:`) => the rule for its tenants.
      # A caller of a kind with no rule can act on each tenant.
      CALLER_RULES = { 'compass' => CompassLink }.freeze

      before_action :no_store
      before_action :set_activity_channel
      before_action :verify_service_token
      around_action :switch_to_tenant_of_token

      rescue_from ActiveRecord::RecordNotFound do
        render_error :not_found, 'not_found'
      end

      private

      attr_reader :service_token, :tenant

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

      def switch_to_tenant_of_token(&)
        @tenant = tenant_of_token
        return refuse(:forbidden, 'tenant_not_linked', @tenant_refusal) unless @tenant

        @tenant.switch(&)
      end

      # @return [Tenant, nil] nil for a refusal. Each refusal gets the same
      #   answer, so the answer hides which tenants exist.
      def tenant_of_token
        tenant_id = service_token.tenant_id
        return deny_tenant('the token has no claim `tenant`') unless tenant_id.is_a?(String) && tenant_id.present?

        found = Tenant.not_deleted.find_by(id: tenant_id)
        return deny_tenant('unknown tenant') unless found
        return deny_tenant('the rule of the caller refuses the tenant') unless allowed_by_caller_rule?(found)

        found
      rescue Apartment::TenantNotFound, ActiveRecord::RecordNotFound
        deny_tenant('the tenant has no schema or no configuration')
      end

      def allowed_by_caller_rule?(candidate)
        rule = CALLER_RULES[caller_kind]
        rule.nil? || rule.allows?(service_token, candidate)
      end

      def caller_kind
        service_token.issuer.partition(':').first
      end

      def deny_tenant(reason)
        @tenant_refusal = reason
        nil
      end

      # For a route below `tenants/:id`: the id in the path must be the tenant of
      # the token. The same answer as a refusal of the tenant rule: it hides
      # which tenants exist.
      def verify_tenant_in_path(id)
        return if id == tenant.id

        refuse(:forbidden, 'tenant_not_linked', 'the tenant id in the path is not the tenant of the token')
      end

      # For a route that only one kind of caller may use. The same answer as a
      # refusal of the tenant rule.
      def verify_caller_kind(kind)
        return if caller_kind == kind

        refuse(:forbidden, 'tenant_not_linked', "the caller is not of the kind #{kind}")
      end

      # LogActivityJob reads the channel. Rails resets `Current` after the request.
      def set_activity_channel
        Current.activity_channel = ACTIVITY_CHANNEL
      end

      # The answer has the code only: the reason can help an attacker, so it
      # goes to the log. `inspect` keeps unverified claims on one line.
      def refuse(status, code, reason, jti: service_token&.jti)
        caller_name = service_token&.issuer
        Rails.logger.warn(
          "[admin_api v2] refused: code=#{code} reason=#{reason.inspect} " \
          "caller=#{caller_name.inspect} jti=#{jti.to_s.first(100).inspect} " \
          "path=#{request.path.inspect}"
        )
        render_error status, code
      end

      def render_error(status, code, message: nil, details: nil)
        render json: { error: { code: code, message: message, details: details }.compact }, status: status
      end

      # The semantic logger adds these values to the log line of the request.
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
