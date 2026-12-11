# frozen_string_literal: true

module AdminApi
  class Engine < ::Rails::Engine
    isolate_namespace AdminApi

    config.to_prepare do
      require 'admin_api/compass_feature_specification'
      AppConfiguration::Settings.add_feature(AdminApi::CompassFeatureSpecification)
    end
  end
end
