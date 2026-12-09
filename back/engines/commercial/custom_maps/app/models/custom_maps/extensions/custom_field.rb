# frozen_string_literal: true

module CustomMaps
  module Extensions
    module CustomField
      def self.included(base)
        base.attr_accessor :map_config_id

        base.has_one :map_config, class_name: 'CustomMaps::MapConfig', as: :mappable, dependent: :destroy
      end
      GEOGRAPHIC_INPUT_TYPES = %w[point line polygon multipoint].freeze
      MAP_CONFIG_INPUT_TYPES = GEOGRAPHIC_INPUT_TYPES + ['page']
      # New 'point' questions can no longer be created, so a copy without answers turns one into
      # the multipoint question that behaves the same.
      POINT_AS_MULTIPOINT_ATTRIBUTES = {
        'input_type' => 'multipoint',
        'select_count_enabled' => true,
        'maximum_select_count' => 1,
        'minimum_select_count' => nil
      }.freeze

      def geographic_input?
        GEOGRAPHIC_INPUT_TYPES.include? input_type
      end

      def point?
        input_type == 'point'
      end

      def supports_map_config?
        MAP_CONFIG_INPUT_TYPES.include? input_type
      end
    end
  end
end
