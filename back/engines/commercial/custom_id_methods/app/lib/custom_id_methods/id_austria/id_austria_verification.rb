# frozen_string_literal: true

module CustomIdMethods::IdAustria
  module IdAustriaVerification
    def verification_method_type
      :omniauth
    end

    def id
      '91068f8a-c4a5-4fc8-ab3e-ca2eb74f9c3c'
    end

    def ui_method_name
      config[:ui_method_name].presence || name
    end

    def config_parameters_schema
      {
        client_id: {
          private: true,
          type: 'string'
        },
        client_secret: {
          private: true,
          type: 'string'
        },
        ui_method_name: {
          type: 'string',
          description: 'The name this verification method will have in the UI'
        },
        enabled_for_verified_actions: {
          private: true,
          type: 'boolean',
          description: 'Whether this verification method should be enabled for verified actions.'
        },
        hide_from_profile: {
          private: true,
          type: 'boolean',
          description: 'Stop prompting users who are not verified to verify on the homepage, in the user menu and in their profile.'
        }
      }
    end

    def entitled?(_auth)
      true
    end

    def locked_attributes
      %i[first_name last_name]
    end

    def locked_custom_fields
      []
    end
  end
end
