# frozen_string_literal: true

module AdminApi
  # The rule for a Compass caller of `/admin_api/v2`: the feature `compass` of
  # the tenant must name the `sub` of the token.
  class CompassLink
    # @param token [ServiceTokens::Verifier::VerifiedToken]
    # @param tenant [Tenant]
    def self.allows?(token, tenant)
      subject = token.subject
      # `present?` refuses an empty `sub`, also when `tenant_host` is empty.
      return false unless subject.is_a?(String) && subject.present?

      link = tenant.configuration.settings('compass')
      link.is_a?(Hash) &&
        link['allowed'] == true && link['enabled'] == true &&
        link['tenant_host'] == subject
    end
  end
end
