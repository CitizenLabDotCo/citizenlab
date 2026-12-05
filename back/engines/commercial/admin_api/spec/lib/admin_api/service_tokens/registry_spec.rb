# frozen_string_literal: true

require 'rails_helper'

describe AdminApi::ServiceTokens::Registry do
  let(:public_pem) { OpenSSL::PKey::EC.generate('prime256v1').public_to_pem }
  let(:entry) { { 'keys' => { 'k1' => public_pem }, 'scopes' => %w[link], 'tenants' => 'linked' } }

  before { allow(ErrorReporter).to receive(:report_msg) }

  describe '.from_json' do
    it 'reads the callers' do
      registry = described_class.from_json({ 'compass:test' => entry, 'staff:test' => entry.merge('tenants' => 'any', 'actor' => 'required') }.to_json)

      expect(registry.caller_names).to eq %w[compass:test staff:test]
      expect(registry.find('compass:test')).to have_attributes(
        name: 'compass:test', scopes: %w[link], tenants: 'linked', actor: nil,
        linked_tenants_only?: true, actor_required?: false
      )
      expect(registry.find('compass:test').keys.keys).to eq %w[k1]
      expect(registry.find('compass:test').keys['k1'].public_to_pem).to eq public_pem
      expect(registry.find('staff:test')).to have_attributes(linked_tenants_only?: false, actor_required?: true)
      expect(ErrorReporter).not_to have_received(:report_msg)
    end

    it 'reads a PEM with `\n` for the line ends, as in an environment file' do
      json = %({"compass:test":{"keys":{"k1":#{public_pem.to_json}},"scopes":["link"],"tenants":"linked"}})

      expect(json).to include('\n')
      expect(json).not_to include("\n")
      expect(described_class.from_json(json).find('compass:test')).to be_present
    end

    it 'is empty when there is no value' do
      expect(described_class.from_json(nil)).to be_empty
      expect(described_class.from_json('')).to be_empty
      expect(described_class.from_json('  ')).to be_empty
      expect(ErrorReporter).not_to have_received(:report_msg)
    end

    it 'is empty, with an error in the log, when the value is not valid JSON' do
      secret_part = 'BEGIN PUBLIC KEY'
      registry = described_class.from_json(%({"compass:test": "#{secret_part}))

      expect(registry).to be_empty
      expect(ErrorReporter).to have_received(:report_msg).with(a_string_including('not valid JSON')).once
      expect(ErrorReporter).not_to have_received(:report_msg).with(a_string_including(secret_part))
    end

    it 'is empty when the value is not an object' do
      expect(described_class.from_json('["compass:test"]')).to be_empty
      expect(described_class.from_json('"compass:test"')).to be_empty
      expect(ErrorReporter).to have_received(:report_msg).twice
    end
  end

  describe 'an entry that is not valid' do
    def registry_with(bad_entry)
      described_class.new('good' => entry, 'bad' => bad_entry)
    end

    private_pem = OpenSSL::PKey::EC.generate('prime256v1').to_pem
    other_curve_pem = OpenSSL::PKey::EC.generate('secp384r1').public_to_pem
    rsa_pem = OpenSSL::PKey::RSA.generate(2048).public_to_pem

    # Each case changes one attribute of a good entry. A nil value removes it.
    {
      'is not an object' => 'compass',
      'has no keys' => { 'keys' => nil },
      'has an empty list of keys' => { 'keys' => {} },
      'has a key that is not PEM' => { 'keys' => { 'k1' => 'nonsense' } },
      'has a private key' => { 'keys' => { 'k1' => private_pem } },
      'has a key on another curve' => { 'keys' => { 'k1' => other_curve_pem } },
      'has an RSA key' => { 'keys' => { 'k1' => rsa_pem } },
      'has no scopes' => { 'scopes' => nil },
      'has scopes that are not a list' => { 'scopes' => 'link' },
      'has no tenant rule' => { 'tenants' => nil },
      'has an unknown tenant rule' => { 'tenants' => 'all' },
      'has an unknown actor rule' => { 'actor' => 'optional' },
      'has an unknown attribute' => { 'tenant' => 'any' }
    }.each do |problem, change|
      it "leaves out a caller that #{problem}, and keeps the others" do
        registry = registry_with(change.is_a?(Hash) ? entry.merge(change).compact : change)

        expect(registry.find('bad')).to be_nil
        expect(registry.find('good')).to be_present
        expect(ErrorReporter).to have_received(:report_msg).with(a_string_including('"bad" is left out')).once
      end
    end

    it 'does not write a key to the log' do
      registry_with('keys' => { 'k1' => private_pem }, 'scopes' => %w[link], 'tenants' => 'linked')

      expect(ErrorReporter).not_to have_received(:report_msg).with(a_string_including('PRIVATE KEY'))
    end
  end

  describe '#find' do
    it 'finds no caller for a name that is not a string' do
      registry = described_class.new('compass:test' => entry)

      expect(registry.find(nil)).to be_nil
      expect(registry.find(['compass:test'])).to be_nil
      expect(registry.find('compass:TEST')).to be_nil
    end
  end

  describe '.current' do
    after { described_class.reset! }

    def stub_variable(value)
      allow(ENV).to receive(:fetch).and_call_original
      allow(ENV).to receive(:fetch).with('ADMIN_API_CALLERS', nil).and_return(value)
      described_class.reset!
    end

    it 'reads the variable ADMIN_API_CALLERS one time' do
      stub_variable({ 'compass:test' => entry }.to_json)
      first = described_class.current
      allow(ENV).to receive(:fetch).with('ADMIN_API_CALLERS', nil).and_return(nil)

      expect(first.caller_names).to eq %w[compass:test]
      expect(described_class.current).to equal first
    end

    it 'is empty when the variable is absent' do
      stub_variable(nil)

      expect(described_class.current).to be_empty
    end

    it 'is empty, and does not raise, when the variable is not valid JSON' do
      stub_variable('{not json')

      expect(described_class.current).to be_empty
      expect(ErrorReporter).to have_received(:report_msg).with(a_string_including('not valid JSON'))
    end
  end
end
