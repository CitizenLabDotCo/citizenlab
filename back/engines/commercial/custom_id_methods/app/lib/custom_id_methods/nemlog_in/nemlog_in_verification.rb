# frozen_string_literal: true

module CustomIdMethods::NemlogIn
  module NemlogInVerification
    def verification_method_type
      :omniauth
    end

    def id
      'e7378672-add2-4eb1-a73b-77a805797eac'
    end

    def config_parameters_schema
      {
        environment: {
          private: true,
          type: 'string',
          description: 'What Nemlog-in environment to use.',
          enum: CustomIdMethods::NemlogIn::NemlogInOmniauth::ENVIRONMENTS.keys
        },
        issuer: {
          private: true,
          type: 'string',
          description: '`entityID` from SP metadata file. Usually domain name with protocol.'
        },
        private_key: {
          private: true,
          type: 'string',
          description: 'Private key. Looks sth like `-----BEGIN PRIVATE KEY-----\nD_zoDdzvVNoCA...\nSHy4aX_pQ...==\n-----END PRIVATE KEY-----`. Public key is specified in the SP metadata file.'
        },
        minimum_age: {
          private: true,
          type: 'integer',
          description: 'Minimum age required to verify (in years). No value means no age minimum.'
        },
        birthday_custom_field_key: {
          private: true,
          type: 'string',
          description: 'The `key` attribute of the custom field where the birthdate should be stored. Leave empty to not store the birthday. If it\'s set, the field will be locked for verified users.'
        },
        birthyear_custom_field_key: {
          private: true,
          type: 'string',
          description: 'The `key` attribute of the custom field where the birthyear should be stored (`birthyear` by default). Leave empty to not store the birthyear. If it\'s set, the field will be locked for verified users.'
        },
        kki_uri: {
          private: true,
          type: 'string',
          description: 'KKI location API URI (Copenhagen municipality lookup, used to derive the municipality code from the CPR number). Leave empty to disable.'
        },
        kki_username: {
          private: true,
          type: 'string',
          description: 'KKI location API basic auth username.'
        },
        kki_password: {
          private: true,
          type: 'string',
          description: 'KKI location API basic auth password.'
        },
        kki_custom_headers: {
          private: true,
          type: 'string',
          description: 'KKI location API custom headers, in this format (no quotes): "Ocp-Apim-Subscription-Key: 6c7924f0..., HEADER2: VALUE2"'
        },
        enabled_for_verified_actions: {
          private: true,
          type: 'boolean',
          description: 'Whether this verification method should be enabled for verified actions.'
        },
        only_show_for_verification: {
          type: 'boolean',
          default: false,
          description: 'Hide this method from the normal sign-in screen. It is then only offered when an action requires verification.'
        }
      }
    end

    def entitled?(auth)
      minimum_age = config[:minimum_age]
      age = auth.extra.raw_info['https://data.gov.dk/model/core/eid/age'].to_i
      raise Verification::VerificationService::NotEntitledError, 'under_minimum_age' if minimum_age.present? && age < minimum_age

      return true unless CustomIdMethods::NemlogIn::KkiLocationApi.new.configured?

      # Without a CPR number the code can never be looked up, so trying again will not help.
      # We use `no_match` a bit opportunistically, because its message fits, even if
      # semantically it does not perfectly match this case. It's not confirmed this case
      # can actually happen. The reports will tell us.
      if cpr_number(auth).blank?
        ErrorReporter.report_msg('NemLog-in response without a CPR number')
        raise Verification::VerificationService::NotEntitledError, 'no_match'
      end

      # Refused even when the user already has a municipality code. That is acceptable because
      # KKI failures should be rare, and KKI is only used on platforms where NemLog-in is not
      # the main way to log in, so nobody gets locked out of email login.
      if lookup_municipality_code(auth).blank?
        raise Verification::VerificationService::NotEntitledError, 'service_error'
      end

      true
    end

    def check_entitled_on_sso?
      true
    end

    def ui_method_name
      'NemLog-in'
    end
  end
end
