# frozen_string_literal: true

require 'base64'
require 'json'
require 'jwt'

module AdminApi
  module ServiceTokens
    # Checks a service token: the header, then the caller and the signature,
    # then the claims. The tenant rule is in the controller.
    class Verifier
      # Seconds that `iat` can be ahead of our clock.
      MAX_IAT_AHEAD = 30
      # The longest life of a token (`exp - iat`), in seconds.
      MAX_LIFETIME = 120

      # The reason is for the log only.
      class InvalidToken < StandardError
        attr_reader :reason
        # The unverified `jti` of the refused token: log it with `inspect`.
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

        def subject? = claims.key?('sub')
      end

      # @param registry [Registry]
      # @param audience [String] the expected claim `aud`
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

        # `alg` first: only an ES256 token reaches a key (`none` and HMAC stop here).
        invalid!('alg is not ES256') unless header['alg'] == ALGORITHM
        invalid!('typ is not the service token type') unless header['typ'] == TYP

        entry = @registry.find(claims['iss']) || invalid!('unknown caller')
        key = (entry.keys[header['kid']] if header['kid'].is_a?(String)) || invalid!('unknown key id')
        verify_signature(token, key)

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
        # The gem checks only the signature: `check_claims` checks the times against `now`.
        JWT.decode(token, key, true, algorithm: ALGORITHM, verify_expiration: false, verify_not_before: false)
      rescue JWT::DecodeError => e
        invalid!("the signature check failed (#{e.class.name.demodulize})")
      end

      def check_claims(claims, now)
        # `aud` must be one string: a list that has the audience is refused too.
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
