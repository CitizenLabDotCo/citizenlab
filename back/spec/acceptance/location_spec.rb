# frozen_string_literal: true

require 'rails_helper'
require 'rspec_api_documentation/dsl'

resource 'Location' do
  explanation 'User request location data.'

  before do
    header 'Content-Type', 'application/json'
  end

  get 'web_api/v1/location/autocomplete' do
    parameter :input, 'Search input', required: true
    parameter :language, 'Language', required: false

    let(:input) { 'New York' }

    before do
      stub_request(:get, 'https://maps.googleapis.com/maps/api/place/autocomplete/json')
        .with(query: hash_including({ input: input }))
        .to_return(
          status: 200,
          body: { 'predictions' => [{ 'description' => 'New York, NY, USA' }] }.to_json,
          headers: { content_type: 'application/json' }
        )
    end

    example_request 'Autocomplete' do
      expect(status).to eq(200)
      expect(response_data[:attributes][:results]).to contain_exactly('New York, NY, USA')
    end
  end

  get 'web_api/v1/location/geocode' do
    parameter :address, 'Address', required: true
    parameter :language, 'Language', required: false

    context 'an address' do
      let(:address) { 'New York' }

      before do
        stub_request(:get, 'https://maps.googleapis.com/maps/api/geocode/json')
          .with(query: hash_including({ address: address }))
          .to_return(
            status: 200,
            body: { 'results' => [{ 'geometry' => { 'location' => { 'lat' => 40.7127753, 'lng' => -74.0059728 } } }] }.to_json,
            headers: { content_type: 'application/json' }
          )
      end

      example_request 'Address Geocoded' do
        expect(status).to eq(200)
        expect(response_data[:attributes][:location]).to eq({ lat: 40.7127753, lng: -74.0059728 })
      end
    end

    context 'co-ordinates' do
      let(:address) { '48.32895308112715,16.04415893554688' }

      example_request 'Exact co-ordinates returned unaltered' do
        expect(status).to eq(200)
        expect(response_data[:attributes][:location]).to eq({ lat: 48.32895308112715, lng: 16.04415893554688 })
      end
    end
  end

  get 'web_api/v1/location/reverse_geocode' do
    parameter :lat, 'Latitude', required: true
    parameter :lng, 'Longitude', required: true
    parameter :language, 'Language', required: false

    let(:lat) { 40.714224 }
    let(:lng) { -73.961452 }

    before do
      stub_request(:get, 'https://maps.googleapis.com/maps/api/geocode/json')
        .with(query: hash_including({ latlng: "#{lat},#{lng}" }))
        .to_return(
          status: 200,
          body: { 'results' => [{ 'formatted_address' => '277 Bedford Ave, Brooklyn, NY 11211, USA' }] }.to_json,
          headers: { content_type: 'application/json' }
        )
    end

    example_request 'Reverse geocode' do
      expect(status).to eq(200)
      expect(response_data[:attributes][:formatted_address]).to eq('277 Bedford Ave, Brooklyn, NY 11211, USA')
    end

    context 'when no co-ordinates are given and Google rejects the request' do
      let(:lat) { nil }
      let(:lng) { nil }

      before do
        stub_request(:get, 'https://maps.googleapis.com/maps/api/geocode/json')
          .with(query: hash_including({ latlng: ',' }))
          .to_return(
            status: 400,
            body: { 'status' => 'INVALID_REQUEST' }.to_json,
            headers: { content_type: 'application/json' }
          )
      end

      example 'Reverse geocode does not fail with a server error' do
        do_request
        expect(status).not_to eq(500)
      end
    end
  end

  get 'web_api/v1/location/autocomplete' do
    context 'without input' do
      example 'Autocomplete is rejected without calling Google' do
        do_request
        expect(status).to eq(422)
        expect(json_response_body).to eq({ errors: { input: [{ error: 'invalid' }] } })
        expect(a_request(:get, /maps.googleapis.com/)).not_to have_been_made
      end
    end

    context 'when Google rejects the request' do
      before do
        stub_request(:get, 'https://maps.googleapis.com/maps/api/place/autocomplete/json')
          .with(query: hash_including({ input: 'New York' }))
          .to_return(status: 400, body: { 'status' => 'INVALID_REQUEST' }.to_json, headers: { content_type: 'application/json' })
      end

      example 'Autocomplete returns no results' do
        do_request(input: 'New York')
        expect(status).to eq(200)
        expect(response_data[:attributes][:results]).to eq([])
      end
    end
  end

  get 'web_api/v1/location/geocode' do
    context 'without an address' do
      example 'Geocode is rejected without calling Google' do
        do_request
        expect(status).to eq(422)
        expect(json_response_body).to eq({ errors: { address: [{ error: 'invalid' }] } })
        expect(a_request(:get, /maps.googleapis.com/)).not_to have_been_made
      end
    end

    [
      [200, { 'status' => 'ZERO_RESULTS', 'results' => [] }],
      [400, { 'status' => 'INVALID_REQUEST' }]
    ].each do |google_status, google_body|
      context "when Google answers #{google_status} without results" do
        before do
          stub_request(:get, 'https://maps.googleapis.com/maps/api/geocode/json')
            .with(query: hash_including({ address: 'Nowhere' }))
            .to_return(status: google_status, body: google_body.to_json, headers: { content_type: 'application/json' })
        end

        example 'Geocode returns no location' do
          do_request(address: 'Nowhere')
          expect(status).to eq(200)
          expect(response_data[:attributes][:location]).to be_nil
        end
      end
    end
  end

  get 'web_api/v1/location/reverse_geocode' do
    [
      [{}, %i[lat lng]],
      [{ lat: '40.7' }, %i[lng]],
      [{ lat: 'abc', lng: '-73.9' }, %i[lat]],
      [{ lat: '40.7', lng: '' }, %i[lng]]
    ].each do |request_params, invalid_params|
      context "with params #{request_params}" do
        example 'Reverse geocode is rejected without calling Google' do
          do_request(request_params)
          expect(status).to eq(422)
          expect(json_response_body[:errors].keys).to eq(invalid_params)
          expect(a_request(:get, /maps.googleapis.com/)).not_to have_been_made
        end
      end
    end

    [
      [200, { 'status' => 'ZERO_RESULTS', 'results' => [] }],
      [400, { 'status' => 'INVALID_REQUEST' }]
    ].each do |google_status, google_body|
      context "when Google answers #{google_status} without results" do
        before do
          stub_request(:get, 'https://maps.googleapis.com/maps/api/geocode/json')
            .with(query: hash_including({ latlng: '40.7,-73.9' }))
            .to_return(status: google_status, body: google_body.to_json, headers: { content_type: 'application/json' })
        end

        example 'Reverse geocode returns no address' do
          do_request(lat: '40.7', lng: '-73.9')
          expect(status).to eq(200)
          expect(response_data[:attributes][:formatted_address]).to be_nil
        end
      end
    end

    ['40.7 ', "40.7\n", ' 40.7', '1e3', '40.7&key=x'].each do |lat_value|
      context "with lat #{lat_value.inspect}" do
        example 'Reverse geocode rejects a malformed number without calling Google' do
          do_request(lat: lat_value, lng: '-73.9')
          expect(status).to eq(422)
          expect(a_request(:get, /maps.googleapis.com/)).not_to have_been_made
        end
      end
    end
  end

  describe 'language and unexpected Google responses' do
    let(:google_calls) do
      {
        'autocomplete' => ['https://maps.googleapis.com/maps/api/place/autocomplete/json', { input: 'Nowhere' }],
        'geocode' => ['https://maps.googleapis.com/maps/api/geocode/json', { address: 'Nowhere' }],
        'reverse_geocode' => ['https://maps.googleapis.com/maps/api/geocode/json', { lat: '40.7', lng: '-73.9' }]
      }
    end

    unexpected_responses = [
      ['an empty body', 502, '', 'text/plain'],
      ['an HTML body', 502, '<html>Bad gateway</html>', 'text/html'],
      ['invalid JSON', 200, '{not json', 'application/json'],
      ['a JSON array', 200, '[]', 'application/json']
    ]

    %w[autocomplete geocode reverse_geocode].each do |endpoint|
      get "web_api/v1/location/#{endpoint}" do
        context 'with a language that needs escaping' do
          before do
            url, = google_calls[endpoint]
            stub_request(:get, url)
              .with(query: hash_including({ language: "en x&key=evil\n" }))
              .to_return(status: 200, body: { 'status' => 'ZERO_RESULTS' }.to_json, headers: { content_type: 'application/json' })
          end

          example "#{endpoint.humanize} sends the language as a single escaped value" do
            _, request_params = google_calls[endpoint]
            do_request(request_params.merge(language: "en x&key=evil\n"))
            expect(status).to eq(200)
            expect(WebMock).to(have_requested(:get, /maps.googleapis.com/).with { |req| Rack::Utils.parse_query(req.uri.query).keys.count('key') == 1 })
          end
        end

        unexpected_responses.each do |description, google_status, body, content_type|
          context "when Google answers with #{description}" do
            before do
              url, = google_calls[endpoint]
              stub_request(:get, url).with(query: hash_including({})).to_return(status: google_status, body: body, headers: { content_type: content_type })
            end

            example "#{endpoint.humanize} returns an empty result" do
              _, request_params = google_calls[endpoint]
              do_request(request_params)
              expect(status).to eq(200)
            end
          end
        end
      end
    end
  end
end
