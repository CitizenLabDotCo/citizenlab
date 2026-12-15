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

  describe '.rehash_for_moved_idea' do
    let(:old_project) { create(:project) }
    let(:new_project) { create(:project) }
    let(:idea) { create(:idea, project: old_project) }
    let(:comment) { create(:comment, idea: idea) }
    let(:other_idea) { create(:idea, project: old_project) }

    it 'rehashes the devices of the idea, its comments and their reactions for the new project' do
      devices = [
        create(:participation_device, trackable: idea),
        create(:participation_device, trackable: comment),
        create(:participation_device, trackable: create(:reaction, reactable: idea)),
        create(:participation_device, trackable: create(:reaction, reactable: comment))
      ]
      untouched = create(:participation_device, trackable: other_idea)
      untouched_hash = untouched.device_hash
      old_hashes = devices.map(&:device_hash)
      idea.update_column(:project_id, new_project.id)

      described_class.rehash_for_moved_idea(idea)

      expect(devices.map { |device| device.reload.device_hash })
        .to eq(old_hashes.map { |old_hash| described_class.rehash_device(new_project.id, old_hash) })
      expect(untouched.reload.device_hash).to eq untouched_hash
    end

    it 'keeps participations from one device on one hash' do
      shared_hash = SecureRandom.hex(32)
      devices = [
        create(:participation_device, trackable: idea, device_hash: shared_hash),
        create(:participation_device, trackable: comment, device_hash: shared_hash)
      ]
      idea.update_column(:project_id, new_project.id)

      described_class.rehash_for_moved_idea(idea)

      expect(devices.map { |device| device.reload.device_hash })
        .to all(eq described_class.rehash_device(new_project.id, shared_hash))
    end
  end
end
