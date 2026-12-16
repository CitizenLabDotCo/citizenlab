# frozen_string_literal: true

module InputTypeStrategy
  class Multipoint < Geographic
    def supports_select_count?
      true
    end

    # A survey opened while this question was still a single point question sends one Point.
    def normalize_value(value)
      normalized = super
      return normalized if !normalized.is_a?(Hash) || normalized['type'] != 'Point' || !position?(normalized['coordinates'])

      { 'type' => 'MultiPoint', 'coordinates' => [normalized['coordinates']] }
    end

    private

    # A GeoJSON position: longitude, latitude and an optional altitude.
    def position?(coordinates)
      coordinates.is_a?(Array) && coordinates.size.between?(2, 3) && coordinates.all?(Numeric)
    end
  end
end
