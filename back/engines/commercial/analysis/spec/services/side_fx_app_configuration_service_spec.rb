# frozen_string_literal: true

require 'rails_helper'

describe SideFxAppConfigurationService do
  let(:service) { described_class.new }
  let(:config) { AppConfiguration.instance }

  def set_redesign(enabled:, allowed: true)
    config.settings['project_backoffice_redesign'] = { 'enabled' => enabled, 'allowed' => allowed }
    config.save!
  end

  describe '#after_update' do
    it 'moves the AI analysis tags when the redesigned back office is turned on' do
      set_redesign(enabled: false)
      set_redesign(enabled: true)

      expect { service.after_update(config) }.to enqueue_job(Analysis::PlatformTagMoveJob)
    end

    it 'does not move them when the redesign stays on, is turned off, or is not allowed' do
      set_redesign(enabled: true)
      config.settings['core']['organization_name'] = { 'en' => 'New name' }
      config.save!
      expect { service.after_update(config) }.not_to enqueue_job(Analysis::PlatformTagMoveJob)

      set_redesign(enabled: false)
      expect { service.after_update(config) }.not_to enqueue_job(Analysis::PlatformTagMoveJob)

      set_redesign(enabled: true, allowed: false)
      expect { service.after_update(config) }.not_to enqueue_job(Analysis::PlatformTagMoveJob)
    end
  end
end
