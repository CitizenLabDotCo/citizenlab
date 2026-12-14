# frozen_string_literal: true

require 'rails_helper'

describe AdminApi::CompassLink do
  let(:compass_host) { 'city.compass.test' }
  let(:tenant) { Tenant.current }
  let(:config) { AppConfiguration.instance }

  before { link_tenant_to_compass(tenant_host: compass_host) }

  def token(claims)
    AdminApi::ServiceTokens::Verifier::VerifiedToken.new(claims: { 'iss' => 'compass:test' }.merge(claims))
  end

  def allows?(claims, candidate = tenant)
    described_class.allows?(token(claims), candidate)
  end

  it 'allows the `sub` that the link names' do
    expect(allows?('sub' => compass_host)).to be true
  end

  it 'refuses another `sub`' do
    expect(allows?('sub' => 'other-city.compass.test')).to be false
    expect(allows?('sub' => compass_host.upcase)).to be false
  end

  it 'refuses a token with no `sub`' do
    expect(allows?({})).to be false
    expect(allows?('sub' => nil)).to be false
  end

  it 'refuses an empty `sub`, also when the link has an empty value' do
    config.settings['compass']['tenant_host'] = ''
    config.save!

    expect(allows?('sub' => '')).to be false
    expect(allows?('sub' => ' ')).to be false
  end

  it 'refuses a `sub` that is not a string' do
    expect(allows?('sub' => [compass_host])).to be false
    expect(allows?('sub' => { 'host' => compass_host })).to be false
  end

  it 'refuses when the feature is allowed and not enabled' do
    SettingsService.new.deactivate_feature!('compass')

    expect(allows?('sub' => compass_host)).to be false
  end

  it 'refuses when the feature is enabled and not allowed' do
    config.settings['compass']['allowed'] = false
    config.save!

    expect(allows?('sub' => compass_host)).to be false
  end

  it 'refuses a tenant with no link' do
    config.settings['compass'] = { 'allowed' => false, 'enabled' => false }
    config.save!

    expect(allows?('sub' => compass_host)).to be false
  end

  # `update_column` skips the validation: the rule must hold for each content of the column.
  it 'refuses when `allowed` or `enabled` is a value that is not `true`' do
    link = { 'allowed' => 'true', 'enabled' => 1, 'tenant_host' => compass_host }
    config.update_column(:settings, config.settings.merge('compass' => link))
    expect(allows?('sub' => compass_host)).to be false

    config.update_column(:settings, config.settings.except('compass'))
    expect(allows?('sub' => compass_host)).to be false
  end

  it 'reads the link of the given tenant, also inside another tenant' do
    other = create(:tenant)
    link_tenant_to_compass(tenant_host: 'other.compass.test', tenant: other)

    expect(allows?({ 'sub' => 'other.compass.test' }, other)).to be true
    expect(allows?({ 'sub' => compass_host }, other)).to be false
    expect(allows?('sub' => 'other.compass.test')).to be false
  end
end
