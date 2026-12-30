# frozen_string_literal: true

module IdMethods
  class Base
    def name
      raise NotImplementedError
    end

    # Whether this method can be used to verify user identities.
    def verification?
      raise NotImplementedError
    end

    # Whether this method can be used for authentication
    # (i.e. sign up and log in with SSO)
    def authentication?
      raise NotImplementedError
    end

    # True if only employees of the organization can use this method, not residents.
    def employee_only?
      false
    end

    # Whether users who are not verified are prompted to verify with this method on the
    # homepage, in the user menu and in their profile. If false, the method can still be
    # required in the access rights.
    def prompt_verification?
      verification? && !employee_only? && !config&.dig(:hide_from_profile)
    end

    # True if this method fakes an identity provider for testing. Outside development, it
    # is then only available on platforms whose lifecycle stage is in
    # IdMethodService::TEST_ONLY_LIFECYCLE_STAGES, whatever the id_config says.
    def test_only?
      false
    end

    # @param [AppConfiguration] configuration
    def omniauth_setup(_configuration, _env)
      raise 'Subclass must implement this method'
    end

    # Public method, does not get overridden in practice.
    # @return [Hash, nil]
    def config
      (AppConfiguration.instance.settings('id_config', 'id_methods') || [])
        .find { |method| method['name'] == name }
        .to_h # if find returns nil
        .except('allowed', 'enabled')
        .symbolize_keys
        .presence
    end

    # It allows to migrate from one provider to another. See how it's overridden.
    def name_for_hashing
      name
    end

    # JSON Schema for each config parameter, used for the AdminHQ settings form.
    # Its key order is the order of the fields in that form.
    # @return [Hash{Symbol => Hash}]
    def config_parameters_schema
      {}
    end

    def config_parameters
      config_parameters_schema.keys
    end

    # The config parameters sent to the front-end in the id methods API. Like app
    # configuration settings, a parameter is public unless its schema marks it
    # private.
    def public_config_parameters
      config_parameters_schema.reject { |_param, schema| schema[:private] }.keys
    end

    def enabled_for_verified_actions?
      return false if config.nil?

      config[:enabled_for_verified_actions] || false
    end

    # Extracts user attributes from the Omniauth response auth.
    # @param [OmniAuth::AuthHash] auth
    # @return [Hash] The user attributes
    def profile_to_user_attrs(_auth)
      {}
    end

    def profile_to_uid(auth)
      auth['uid']
    end

    def filter_auth_to_persist(auth)
      auth
    end

    # @return [Array<Symbol>] Returns a list of user attributes that can be updated from the auth response hash
    #
    # Every locked attribute is updateable, and if there is at least 1 locked custom field,
    # :custom_field_values will be included in the list of updateable attributes.
    def updateable_user_attrs
      result = respond_to?(:locked_attributes) ? locked_attributes.dup : []
      result << :custom_field_values if respond_to?(:locked_custom_fields) && locked_custom_fields.any?

      # :email is also the one attribute here that listing does not get written. Every
      # other one lands as-is through the slice in UserService.update_in_sso!, whereas
      # UserService#resolve_sso_email! takes the address from here and then decides for
      # itself whether to write it, going by whether the SSO vouches for it and what the
      # user already has.
      result << :email if !AppConfiguration.instance.feature_activated?('password_login')
      result
    end

    def can_merge?(_user, _user_attrs, _sso_verification_param_value)
      true
    end

    # It never runs if #can_merge? always returns true.
    # So, override only if you need to override #can_merge?
    def merging_error_code
      raise NotImplementedError
    end

    # Whether the email that this method returns can link a first sign-in to an existing
    # account that has a role. Only for the methods that the organisation's own staff sign
    # in with: it then manages the accounts and their addresses itself. #employee_only?
    # does not give this: employees can also be people who only take part.
    def links_role_accounts_by_email?
      false
    end

    def confirmed_email_always_present?
      false
    end

    def email_confirmed?(auth)
      raw_info = auth&.dig(:extra, :raw_info)
      email_verified = auth&.info&.email_verified
      email_verified ||= raw_info[:email_verified] if raw_info.is_a?(Hash)
      !!email_verified
    end

    def enforced_email_domains
      []
    end
  end
end
