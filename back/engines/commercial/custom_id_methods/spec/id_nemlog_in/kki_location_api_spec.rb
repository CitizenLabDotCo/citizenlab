# frozen_string_literal: true

require 'rails_helper'
require 'savon/mock/spec_helper'

describe CustomIdMethods::NemlogIn::KkiLocationApi do
  let(:cpr_number) { '1234567890' }
  let(:base_uri) { 'http://api.example.com/' }
  let(:full_uri) { base_uri + cpr_number }

  before do
    configuration = AppConfiguration.instance
    settings = configuration.settings
    settings['id_config'] = {
      allowed: true,
      enabled: true,
      id_methods: [
        {
          name: 'nemlog_in',
          kki_uri: base_uri,
          kki_username: 'username',
          kki_password: 'password',
          kki_custom_headers: 'h1: value1, h2: value2'
        }
      ]
    }
    configuration.save!
  end

  it 'returns municipality code' do
    stub_request(:get, full_uri).to_return(
      body: '{"cprMunicipalityCode": "123"}',
      headers: { 'Content-Type' => 'application/json' }
    )

    expect(ErrorReporter).not_to receive(:report_msg)
    result = described_class.new.municipality_code(cpr_number)
    expect(result).to eq('123')
  end

  it 'logs error if response is not successful' do
    stub_request(:get, full_uri).to_return(status: 500)

    expect(ErrorReporter).to receive(:report_msg)
      .with('Error in KKI Location API', extra: { status_code: 500, cpr_number: cpr_number })
      .and_call_original

    result = described_class.new.municipality_code(cpr_number)
    expect(result).to be_nil
  end

  it 'logs error if the request times out' do
    stub_request(:get, full_uri).to_timeout

    expect(ErrorReporter).to receive(:report_msg)
      .with('Error in KKI Location API', extra: { error: 'Net::OpenTimeout', cpr_number: cpr_number })
      .and_call_original

    result = described_class.new.municipality_code(cpr_number)
    expect(result).to be_nil
  end

  it 'logs a missing municipality code if a successful response has none' do
    stub_request(:get, full_uri).to_return(
      body: '{"other": "value"}',
      headers: { 'Content-Type' => 'application/json' }
    )

    expect(ErrorReporter).to receive(:report_msg)
      .with('No municipality code in KKI Location API response', extra: { status_code: 200, cpr_number: cpr_number })
      .and_call_original

    result = described_class.new.municipality_code(cpr_number)
    expect(result).to be_nil
  end

  it 'logs a missing municipality code if a successful response is not JSON' do
    stub_request(:get, full_uri).to_return(
      body: '<html>cprMunicipalityCode</html>',
      headers: { 'Content-Type' => 'text/html' }
    )

    expect(ErrorReporter).to receive(:report_msg)
      .with('No municipality code in KKI Location API response', extra: { status_code: 200, cpr_number: cpr_number })
      .and_call_original

    result = described_class.new.municipality_code(cpr_number)
    expect(result).to be_nil
  end

  describe '#configured?' do
    it 'is true when a KKI URI is set' do
      expect(described_class.new).to be_configured
    end

    context 'without a KKI URI' do
      before do
        configuration = AppConfiguration.instance
        configuration.settings['id_config']['id_methods'].first.delete('kki_uri')
        configuration.save!
      end

      it 'is false' do
        expect(described_class.new).not_to be_configured
      end

      it 'does not call the API' do
        expect(described_class.new.municipality_code(cpr_number)).to be_nil
        expect(a_request(:get, full_uri)).not_to have_been_made
      end
    end
  end
end
