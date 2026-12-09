# frozen_string_literal: true

# The widget themes became friendly, calm and civic. Every platform stores a theme, the
# default one even with the feature off, and the settings are checked against the schema on
# every save, so a theme no longer allowed would make the next save fail. `friendly` is
# allowed before and after this change, so the old code still accepts it after a rollback.
class ReplaceRetiredWidgetThemes < ActiveRecord::Migration[7.2]
  THEMES = %w[friendly calm civic].freeze

  def up
    return if Apartment::Tenant.current == 'public'

    app_config = AppConfiguration.instance
    return unless app_config

    settings = app_config.settings
    themed_widgets = settings['themed_widgets']
    return if themed_widgets.nil? || THEMES.include?(themed_widgets['widget_theme'])

    themed_widgets['widget_theme'] = 'friendly'
    # Only this value changes, so the rest of the settings are not checked again here.
    app_config.update_column(:settings, settings)
  end

  def down
    # Nothing to undo: friendly is a valid theme before this change too.
  end
end
