# frozen_string_literal: true

require 'citizen_lab/mixins/feature_specification'

module AdminApi
  # The link of a platform with a tenant of Go Vocal Compass. AdminApi::CompassLink
  # compares `tenant_host` with the `sub` of a service token.
  #
  # Only Go Vocal writes the link: keep `admin_writable_setting_names` empty.
  module CompassFeatureSpecification
    extend CitizenLab::Mixins::FeatureSpecification

    def self.feature_name
      'compass'
    end

    def self.feature_title
      'Compass link'
    end

    def self.feature_description
      'Links this platform to a tenant of Go Vocal Compass. Done automatically for new tenants.'
    end

    def self.allowed_by_default
      false
    end

    def self.enabled_by_default
      false
    end

    # `private`: the setting stays in the back end.
    add_setting 'tenant_host', schema: {
      type: 'string',
      title: 'Compass tenant host',
      description: 'The host of the linked Compass tenant, for example "city.compass.example.com".',
      private: true
    }
  end
end
