# frozen_string_literal: true

require 'json'
require 'openssl'

module AdminApi
  module ServiceTokens
    # The callers that can use `/admin_api/v2`. The source is the variable
    # ADMIN_API_CALLERS: one JSON object, with the name of each caller as key.
    #
    #   { "<caller>": { "keys": { "<key id>": "<public key, PEM>" } } }
    #
    # An entry is a name and its keys, and nothing more. A caller in the
    # registry can call each route of `/admin_api/v2`.
    #
    # - `keys`: EC public keys on the curve P-256. More than one key lets a
    #   caller change its key with no downtime.
    # - An entry with another attribute is left out. A registry that is written
    #   for a later version (with scopes, or with a rule per caller) must never
    #   be read as "all rights".
    #
    # The registry fails closed. No variable means no callers. A value that is
    # not valid JSON means no callers. An entry that is not valid is left out.
    # Each problem is written to the log, and none of them stops the boot.
    class Registry
      ENV_VAR = 'ADMIN_API_CALLERS'
      CURVE = 'prime256v1'
      ATTRIBUTES = %w[keys].freeze

      Caller = Struct.new(:name, :keys, keyword_init: true)

      class InvalidEntry < StandardError; end

      class << self
        # The registry of this process. It is read one time, at the first use.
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
          # The value can hold keys. Do not write it to the log.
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

        # Only the names of the attributes go to the log, never a value.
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
        # A private key must never be in a registry.
        raise InvalidEntry, "the key #{key_id.inspect} is a private key" if key.private?

        key
      end
    end
  end
end
