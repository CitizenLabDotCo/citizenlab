# frozen_string_literal: true

require 'rails_helper'

RSpec.describe ParticipationDevice do
  describe '.hash_device' do
    let(:project_id) { SecureRandom.uuid }
    let(:device_hash) { described_class.hash_device(project_id, '1.2.3.4', 'Firefox') }

    it 'is the same for the same project, IP and user agent' do
      expect(described_class.hash_device(project_id, '1.2.3.4', 'Firefox')).to eq device_hash
    end

    it 'differs between projects' do
      expect(described_class.hash_device(SecureRandom.uuid, '1.2.3.4', 'Firefox')).not_to eq device_hash
    end

    it 'differs between IPs and between user agents' do
      expect(described_class.hash_device(project_id, '1.2.3.5', 'Firefox')).not_to eq device_hash
      expect(described_class.hash_device(project_id, '1.2.3.4', 'Safari')).not_to eq device_hash
    end

    it 'is not a plain hash of the inputs' do
      expect(device_hash).not_to eq Digest::SHA256.hexdigest([project_id, '1.2.3.4', 'Firefox'].join("\n"))
    end
  end

  describe '.rehash_device' do
    let(:old_hash) { described_class.hash_device(SecureRandom.uuid, '1.2.3.4', 'Firefox') }
    let(:new_project_id) { SecureRandom.uuid }

    it 'is the same for the same old hash and project' do
      rehashed = described_class.rehash_device(new_project_id, old_hash)

      expect(described_class.rehash_device(new_project_id, old_hash)).to eq rehashed
    end

    it 'differs from the old hash and between projects' do
      rehashed = described_class.rehash_device(new_project_id, old_hash)

      expect(rehashed).not_to eq old_hash
      expect(described_class.rehash_device(SecureRandom.uuid, old_hash)).not_to eq rehashed
    end
  end
end
