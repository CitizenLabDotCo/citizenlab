# frozen_string_literal: true

require 'citizen_lab/mixins/feature_specification'

module AdminApi
  # The link of a platform with a tenant of Go Vocal Compass. The feature and
  # its two settings are the link data: a call of Compass to `/admin_api/v2` is
  # valid only when the feature is active, `caller` is equal to the issuer of
  # the token and `tenant_host` is equal to its subject.
  #
  # Only Go Vocal writes the link. No setting is in
  # `admin_writable_setting_names`, so the admins of the platform cannot change
  # the link through the web API.
  module CompassFeatureSpecification
    extend CitizenLab::Mixins::FeatureSpecification

    def self.feature_name
      'compass'
    end

    def self.feature_title
      'Compass link'
    end

    def self.feature_description
      'Links this platform to a tenant of Go Vocal Compass. Only Go Vocal sets the link.'
    end

    def self.allowed_by_default
      false
    end

    def self.enabled_by_default
      false
    end

    # `private`: the web API does not send these settings to the front end.
    add_setting 'caller', schema: {
      type: 'string',
      title: 'Caller',
      description: 'The name of the Compass deployment that can call for this platform, in the form "compass:<deployment>".',
      private: true
    }
    add_setting 'tenant_host', schema: {
      type: 'string',
      title: 'Compass tenant host',
      description: 'The host of the linked Compass tenant, for example "city.compass.example.com".',
      private: true
    }
  end
end
