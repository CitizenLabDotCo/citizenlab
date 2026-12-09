# frozen_string_literal: true

require 'rails_helper'

RSpec.describe ParticipationDeviceService do
  describe '.track' do
    let(:project) { create(:project, track_participation_device: true) }
    let(:idea) { create(:idea, project: project) }
    let(:iphone) do
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 ' \
        '(KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
    end

    before do
      SettingsService.new.activate_feature!('participation_device_tracking')
      Current.web_request = true
      Current.request_user_id = idea.author_id
    end

    it 'records the device hash and the browser details, without location tracking' do
      expect(ParticipationLocationService.enabled_for?(project)).to be false
      expect { described_class.track(idea, '1.2.3.4', iphone) }.to change(ParticipationDevice, :count).by(1)

      expect(idea.reload.participation_device).to have_attributes(
        device_hash: ParticipationDevice.hash_device(project.id, '1.2.3.4', iphone),
        device_type: 'mobile',
        browser_name: 'Safari',
        os_name: 'iOS (iPhone)'
      )
    end

    it 'still names the browser for a user agent over the parser size limit' do
      long_user_agent = "#{iphone} #{'x' * Browser.user_agent_size_limit}"

      described_class.track(idea, '1.2.3.4', long_user_agent)

      expect(idea.reload.participation_device).to have_attributes(
        device_hash: ParticipationDevice.hash_device(project.id, '1.2.3.4', long_user_agent),
        device_type: 'mobile',
        browser_name: 'Safari',
        os_name: 'iOS (iPhone)'
      )
    end

    it 'does nothing for an anonymous post' do
      comment = create(:comment, idea: idea, anonymous: true)

      expect { described_class.track(comment, '1.2.3.4', iphone) }.not_to change(ParticipationDevice, :count)
    end

    it 'does nothing without an IP' do
      expect { described_class.track(idea, nil, iphone) }.not_to change(ParticipationDevice, :count)
    end

    it 'does nothing when the feature is off' do
      SettingsService.new.deactivate_feature!('participation_device_tracking')

      expect { described_class.track(idea, '1.2.3.4', iphone) }.not_to change(ParticipationDevice, :count)
    end

    it 'does nothing when the project does not track devices' do
      project.update!(track_participation_device: false)

      expect { described_class.track(idea, '1.2.3.4', iphone) }.not_to change(ParticipationDevice, :count)
    end
  end

  describe '.enabled_for? and .exported_for?' do
    using RSpec::Parameterized::TableSyntax

    where(:feature, :project_tracks, :private_attributes, :enabled, :exported) do
      true  | true  | true  | true  | true
      true  | true  | false | true  | false
      false | true  | true  | false | false
      true  | false | true  | false | false
    end

    with_them do
      it 'depend on the feature, the project setting and, for exports, private attributes' do
        if feature
          SettingsService.new.activate_feature!('participation_device_tracking')
        else
          SettingsService.new.deactivate_feature!('participation_device_tracking')
        end
        config = AppConfiguration.instance
        config.settings['core']['private_attributes_in_export'] = private_attributes
        config.save!
        project = create(:project, track_participation_device: project_tracks)

        expect(described_class.enabled_for?(project)).to be enabled
        expect(described_class.exported_for?(project)).to be exported
      end
    end
  end

  describe '.exported_project_ids' do
    it 'keeps only the projects whose exports include the device' do
      SettingsService.new.activate_feature!('participation_device_tracking')
      tracked = create(:project, track_participation_device: true)
      untracked = create(:project)

      expect(described_class.exported_project_ids([tracked.id, untracked.id])).to eq [tracked.id]
    end

    it 'skips the query when the platform does not export the device' do
      tracked = create(:project, track_participation_device: true)

      expect(Project).not_to receive(:where)
      expect(described_class.exported_project_ids([tracked.id])).to eq []
    end
  end

  describe '.rehash_moved_idea' do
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

      described_class.rehash_moved_idea(idea)

      expect(devices.map { |device| device.reload.device_hash })
        .to eq(old_hashes.map { |old_hash| ParticipationDevice.rehash_device(new_project.id, old_hash) })
      expect(untouched.reload.device_hash).to eq untouched_hash
    end
  end
end
