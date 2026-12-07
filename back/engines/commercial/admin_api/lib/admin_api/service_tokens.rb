# frozen_string_literal: true

module AdminApi
  # Service tokens: the signed JWTs with a short life that other Go Vocal
  # services send to `/admin_api/v2`. The registry has the callers and their
  # public keys. This side only checks tokens.
  module ServiceTokens
    ALGORITHM = 'ES256'
    TYP = 'govocal-service+jwt'

    # The claim `aud` must be exactly this product name, so a token for
    # another product is refused.
    AUDIENCE = 'engage'
  end
end

require 'admin_api/service_tokens/registry'
require 'admin_api/service_tokens/verifier'
