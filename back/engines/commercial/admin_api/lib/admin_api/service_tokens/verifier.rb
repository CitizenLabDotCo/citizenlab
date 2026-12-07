# frozen_string_literal: true

require 'base64'
require 'json'
require 'jwt'

module AdminApi
  module ServiceTokens
    # Checks a service token: the first three steps of the fixed check order.
    #
    # 1. Parse the token. Check `alg` and `typ`.
    # 2. Find the caller `iss` and its key `kid`. Verify the signature.
    # 3. Check `aud`, `exp` and `iat`.
    #
    # The first failure ends the check. The tenant rule (step 4) belongs to the
    # controller: it needs the tenants.
    class Verifier
      # A token can be at most this many seconds ahead of our clock.
      MAX_IAT_AHEAD = 30
      # The longest life of a token, in seconds (`exp - iat`).
      MAX_LIFETIME = 120

      # The reason is for the log only. An answer must never show it.
      class InvalidToken < StandardError
        attr_reader :reason
        # The claim `jti` of the refused token, when it could be read. It is
        # not verified: write it to the log with `inspect`.
        attr_accessor :jti

        def initialize(reason)
          @reason = reason
          super
        end
      end

      VerifiedToken = Struct.new(:caller, :claims, keyword_init: true) do
        def issuer = claims['iss']
        def jti = claims['jti']
        def tenant_id = claims['tenant']
        def subject = claims['sub']

        # True when the token has the claim `sub`, also with an empty value.
        def subject? = claims.key?('sub')
      end

      # @param registry [Registry]
      # @param audience [String] the product of this receiver. The claim `aud`
      #   must be exactly this string.
      def initialize(registry:, audience:)
        @registry = registry
        @audience = audience
      end

      # @param token [String] the JWT in compact form
      # @param now [Integer] the time of the check, in seconds since the epoch
      # @return [VerifiedToken]
      # @raise [InvalidToken]
      def verify(token, now: Time.now.to_i)
        header, claims = parse(token)

        # Step 1. The header decides the algorithm before a key is used: a token
        # with `none` or with an HMAC algorithm never reaches a key.
        invalid!('alg is not ES256') unless header['alg'] == ALGORITHM
        invalid!('typ is not the service token type') unless header['typ'] == TYP

        # Step 2.
        entry = @registry.find(claims['iss']) || invalid!('unknown caller')
        key = (entry.keys[header['kid']] if header['kid'].is_a?(String)) || invalid!('unknown key id')
        verify_signature(token, key)

        # Step 3.
        check_claims(claims, now)

        VerifiedToken.new(caller: entry, claims: claims)
      rescue InvalidToken => e
        e.jti = claims['jti'] if claims
        raise
      end

      private

      def parse(token)
        segments = token.to_s.split('.', -1)
        invalid!('not a token with three parts') unless segments.size == 3

        header, claims = segments.first(2).map { |segment| decode_segment(segment) }
        invalid!('the header or the claims are not a JSON object') unless header.is_a?(Hash) && claims.is_a?(Hash)

        [header, claims]
      end

      def decode_segment(segment)
        JSON.parse(Base64.urlsafe_decode64(segment))
      rescue ArgumentError, JSON::ParserError
        invalid!('a part of the token cannot be decoded')
      end

      def verify_signature(token, key)
        # The claims are checked below against `now`, so the gem checks only
        # the signature. It accepts no algorithm other than ES256.
        JWT.decode(token, key, true, algorithm: ALGORITHM, verify_expiration: false, verify_not_before: false)
      rescue JWT::DecodeError => e
        invalid!("the signature check failed (#{e.class.name.demodulize})")
      end

      def check_claims(claims, now)
        # A list is refused, also a list that has the audience.
        invalid!('aud is not this receiver') unless claims['aud'].is_a?(String) && claims['aud'] == @audience

        exp = claims['exp']
        iat = claims['iat']
        invalid!('exp or iat is not a number') unless exp.is_a?(Numeric) && iat.is_a?(Numeric)

        invalid!('expired') unless exp > now
        invalid!('iat is too far in the future') if iat > now + MAX_IAT_AHEAD
        invalid!('the life of the token is too long') if exp - iat > MAX_LIFETIME
      end

      def invalid!(reason)
        raise InvalidToken, reason
      end
    end
  end
end
