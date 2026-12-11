# frozen_string_literal: true

class Location::Service
  OK_STATUSES = %w[OK ZERO_RESULTS]

  def autocomplete(input, language)
    response = http_get('https://maps.googleapis.com/maps/api/place/autocomplete/json', input: input, language: language)
    { results: Array(response['predictions']).pluck('description') }
  end

  def geocode(address, language)
    # Pass through unaltered if valid co-ordinates are entered
    coordinates_regex = /^[-+]?([1-8]?\d(\.\d+)?|90(\.0+)?),\s*[-+]?(180(\.0+)?|((1[0-7]\d)|([1-9]?\d))(\.\d+)?)$/
    if coordinates_regex.match? address
      split_coordinates = address.split(',')
      location = { lat: split_coordinates[0].to_f, lng: split_coordinates[1].to_f }
    else
      response = http_get('https://maps.googleapis.com/maps/api/geocode/json', address: address, language: language)
      location = first_result(response)&.dig('geometry', 'location')
    end
    { location: location }
  end

  def reverse_geocode(lat, lng, language)
    response = http_get('https://maps.googleapis.com/maps/api/geocode/json', latlng: "#{lat},#{lng}", language: language)
    { formatted_address: first_result(response)&.dig('formatted_address') }
  end

  private

  # Google's error responses and ZERO_RESULTS have no (or empty) results.
  def first_result(response)
    Array(response['results']).first
  end

  # Always returns a Hash: an empty or non-JSON body from Google is treated as an empty response.
  def http_get(url, params)
    query = params.merge(language: params[:language].to_s.presence).compact
    response = HTTParty.get(url, query: query.merge(key: api_key))
    body = parse_body(response)

    if !response.success? || OK_STATUSES.exclude?(body['status'])
      ErrorReporter.report(GoogleMapsApiError.new, extra: { url: url, query: query, response: response.body.to_s.first(1000) })
    end

    body
  end

  def parse_body(response)
    parsed = response.parsed_response
    parsed.is_a?(Hash) ? parsed : {}
  rescue JSON::ParserError
    {}
  end

  def api_key
    ENV.fetch('GOOGLE_MAPS_API_KEY', nil)
  end

  class GoogleMapsApiError < StandardError; end
end
