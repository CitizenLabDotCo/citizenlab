# frozen_string_literal: true

module AdminApi
  # Service tokens: the signed tokens that other Go Vocal services send to
  # `/admin_api/v2`. A token is a JWT with the algorithm ES256 and a life of
  # 60 seconds. The registry of callers says which services can call, and with
  # which keys.
  #
  # This cluster only checks tokens. It does not sign them.
  module ServiceTokens
    ALGORITHM = 'ES256'
    TYP = 'govocal-service+jwt'

    # The claim `aud` of each token must be exactly this string. The audience
    # is the product, with no cluster name: a token that a service makes for
    # another product does not work here.
    AUDIENCE = 'engage'
  end
end

require 'admin_api/service_tokens/registry'
require 'admin_api/service_tokens/verifier'
