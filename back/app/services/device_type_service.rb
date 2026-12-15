# frozen_string_literal: true

# Parses user agents with the Browser gem and names their device category,
# shared by impact tracking sessions and participation device tracking so that
# both report the same categories.
class DeviceTypeService
  # The Browser gem refuses user agents over its size limit. The browser and OS
  # are named at the start, so parsing the start still names them.
  def self.browser(user_agent)
    Browser.new(user_agent.to_s.first(Browser.user_agent_size_limit - 1))
  end

  def self.device_type(browser)
    return 'mobile' if browser.device.mobile?
    return 'tablet' if browser.device.tablet?

    'desktop_or_other'
  end
end
