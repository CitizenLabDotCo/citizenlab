# frozen_string_literal: true

# The review queue no longer has a feature of its own: it is open wherever AI
# analysis is on. The settings are checked against the schema on every save,
# and the schema no longer has `input_review_queue`, so the next save would
# fail on platforms that still store it.
class RemoveInputReviewQueueSetting < ActiveRecord::Migration[7.2]
  def up
    return if Apartment::Tenant.current == 'public'

    app_config = AppConfiguration.instance
    return if !app_config.settings.key?('input_review_queue')

    app_config.update!(settings: app_config.settings.except('input_review_queue'))
  end

  def down; end
end
