# frozen_string_literal: true

class ParticipationDeviceService
  class << self
    def track(trackable, remote_ip, user_agent)
      return if remote_ip.blank?
      return unless enabled_for?(trackable.project) && ParticipationTrackingService.track?(trackable)

      browser = DeviceTypeService.browser(user_agent)
      ParticipationDevice.create!(
        trackable: trackable,
        device_hash: ParticipationDevice.hash_device(trackable.project.id, remote_ip, user_agent),
        device_type: DeviceTypeService.device_type(browser),
        browser_name: browser.name,
        os_name: browser.platform.name
      )
    end

    def enabled_for?(project)
      AppConfiguration.instance.feature_activated?('participation_device_tracking') &&
        !!project&.track_participation_device
    end

    # The device is private data, so exports only include it where the
    # platform allows private attributes in exports.
    def exported_for?(project)
      enabled_for?(project) && AppConfiguration.instance.private_attributes_in_export?
    end

    # For exports spanning several projects. Same rules as exported_for?,
    # with the platform checks first so most tenants skip the query.
    def exported_project_ids(project_ids)
      return [] unless AppConfiguration.instance.feature_activated?('participation_device_tracking') &&
                       AppConfiguration.instance.private_attributes_in_export?

      Project.where(id: project_ids, track_participation_device: true).pluck(:id)
    end
  end
end
