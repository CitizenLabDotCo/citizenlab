# frozen_string_literal: true

module AdminApi
  # Service tokens: the signed tokens that other Go Vocal services send to
  # `/admin_api/v2`. A token is a JWT with the algorithm ES256 and a life of
  # 60 seconds. The registry of callers says which services can call, with
  # which keys, and what they can do.
  #
  # This cluster only checks tokens. It does not sign them.
  module ServiceTokens
    ALGORITHM = 'ES256'
    TYP = 'govocal-service+jwt'

    # The name of this cluster as a receiver. It must be equal to the claim
    # `aud` of each token.
    def self.own_name
      "engage:#{CL2_CLUSTER}"
    end
  end
end

require 'admin_api/service_tokens/registry'
require 'admin_api/service_tokens/verifier'
