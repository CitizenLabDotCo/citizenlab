# frozen_string_literal: true

require 'rails_helper'

describe AdminApi::CompassFeatureSpecification do
  let(:settings_schema) { AppConfiguration::Settings.json_schema }
  let(:schema) { settings_schema.dig('properties', 'compass') }

  it 'is a feature of the app configuration, with the one setting of the link' do
    expect(schema['properties'].keys).to match_array %w[allowed enabled tenant_host]
    expect(schema.dig('properties', 'tenant_host', 'type')).to eq 'string'
  end

  it 'is not allowed and not enabled by default' do
    expect(schema.dig('properties', 'allowed', 'default')).to be false
    expect(schema.dig('properties', 'enabled', 'default')).to be false
  end

  it 'gives a tenant no link until Go Vocal writes one' do
    settings = SettingsService.new.add_missing_features({}, settings_schema)

    expect(settings['compass']).to eq('allowed' => false, 'enabled' => false)
  end

  # Only super admins (Go Vocal staff) and the admin API can change a setting
  # that is not writable for admins.
  it 'has no setting that the admins of a platform can change' do
    writable = SettingsService.new.admin_writable_settings(settings_schema)

    expect(writable.map(&:first)).not_to include('compass')
    expect(described_class.admin_writable_setting_names).to be_empty
  end

  it 'keeps the link data out of the settings that the web API sends to the front end' do
    settings = { 'compass' => { 'allowed' => true, 'enabled' => true, 'tenant_host' => 'city.compass.test' } }

    expect(SettingsService.new.format_for_front_end(settings, settings_schema))
      .to eq('compass' => { 'allowed' => true, 'enabled' => true })
  end

  it 'accepts a link, and an empty value for a link that was removed' do
    config = AppConfiguration.instance
    config.settings['compass'] = { 'allowed' => true, 'enabled' => true, 'tenant_host' => 'city.compass.test' }
    expect(config).to be_valid

    config.settings['compass'] = { 'allowed' => true, 'enabled' => false, 'tenant_host' => '' }
    expect(config).to be_valid
  end

  it 'refuses a setting that is not in the schema' do
    config = AppConfiguration.instance
    config.settings['compass'] = { 'allowed' => true, 'enabled' => true, 'cluster' => 'local' }

    expect(config).not_to be_valid
  end

  # An earlier version of the link had a setting `caller`. The settings of such
  # a tenant are not valid until the clean-up removes the key
  # (`cl2back:clean_tenant_settings`, at each deploy before the new code serves).
  describe 'a setting `caller` that an earlier version stored' do
    let(:config) { AppConfiguration.instance }

    before do
      settings = config.settings.merge(
        'compass' => { 'allowed' => true, 'enabled' => true, 'caller' => 'compass:test', 'tenant_host' => 'city.compass.test' }
      )
      config.update_column(:settings, settings)
      config.reload
    end

    it 'loads, and does not pass the validation' do
      expect(config.settings('compass', 'caller')).to eq 'compass:test'
      expect(config).not_to be_valid
    end

    it 'is removed by the clean-up of the settings, and the link stays' do
      config.cleanup_settings

      expect(config.settings('compass')).to eq('allowed' => true, 'enabled' => true, 'tenant_host' => 'city.compass.test')
      expect(config).to be_valid
    end
  end
end
