# frozen_string_literal: true

require 'json'
require 'openssl'

module AdminApi
  module ServiceTokens
    # The callers that can use `/admin_api/v2`, from the variable ADMIN_API_CALLERS:
    #
    #   { "<caller>": { "keys": { "<key id>": "<EC public key on P-256, PEM>" } } }
    #
    # A second key lets a caller change its key with no downtime.
    # The registry fails closed: a bad value or entry is reported and left out,
    # and the boot continues.
    class Registry
      ENV_VAR = 'ADMIN_API_CALLERS'
      CURVE = 'prime256v1'
      ATTRIBUTES = %w[keys].freeze

      Caller = Struct.new(:name, :keys, keyword_init: true)

      class InvalidEntry < StandardError; end

      class << self
        def current
          @current ||= from_env
        end

        def reset!
          @current = nil
        end

        def from_env
          from_json(ENV.fetch(ENV_VAR, nil))
        end

        # @param json [String, nil]
        def from_json(json)
          return new({}) if json.blank?

          data = JSON.parse(json)
          raise JSON::ParserError, 'the top level is not an object' unless data.is_a?(Hash)

          new(data)
        rescue JSON::ParserError
          # The value can hold keys, so the report has only the name of the variable.
          report("#{ENV_VAR} is not valid JSON. No caller can use /admin_api/v2.")
          new({})
        end

        def report(message)
          ErrorReporter.report_msg("[admin_api v2] #{message}")
        end
      end

      # @param data [Hash] the parsed JSON: caller name => entry
      def initialize(data)
        @callers = {}
        data.each do |name, entry|
          @callers[name] = build_caller(name, entry)
        rescue InvalidEntry => e
          self.class.report("#{ENV_VAR}: the caller #{name.inspect} is left out: #{e.message}.")
        end
        @callers.freeze
      end

      # @return [Caller, nil]
      def find(name)
        @callers[name] if name.is_a?(String)
      end

      def caller_names
        @callers.keys
      end

      def empty?
        @callers.empty?
      end

      private

      def build_caller(name, entry)
        raise InvalidEntry, 'the name is empty' if name.blank?
        raise InvalidEntry, 'the entry is not an object' unless entry.is_a?(Hash)

        # An unknown attribute can be a limit on the caller, so the entry is
        # left out. The log gets only the names: a value can be a secret.
        unknown = entry.keys - ATTRIBUTES
        raise InvalidEntry, "unknown attributes: #{unknown.join(', ')}" if unknown.any?

        Caller.new(name: name, keys: build_keys(entry['keys'])).freeze
      end

      def build_keys(keys)
        raise InvalidEntry, '`keys` must be an object with one key or more' unless keys.is_a?(Hash) && keys.any?

        keys.to_h { |key_id, pem| [key_id, build_key(key_id, pem)] }.freeze
      end

      def build_key(key_id, pem)
        raise InvalidEntry, 'a key id is empty' if key_id.blank?

        key = begin
          # The empty password prevents a prompt when the PEM is encrypted.
          OpenSSL::PKey.read(pem.to_s, '')
        rescue OpenSSL::PKey::PKeyError
          raise InvalidEntry, "the key #{key_id.inspect} is not a PEM key"
        end

        unless key.is_a?(OpenSSL::PKey::EC) && key.group.curve_name == CURVE
          raise InvalidEntry, "the key #{key_id.inspect} is not an EC key on the curve P-256"
        end
        raise InvalidEntry, "the key #{key_id.inspect} is a private key" if key.private?

        key
      end
    end
  end
end
