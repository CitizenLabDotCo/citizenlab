# frozen_string_literal: true

# Every platform stores a widget theme, the default one even with the feature off, and the
# settings are checked against the schema on every save, so a theme the schema no longer
# allows would make the next save fail. `friendly` is allowed by the schema before and after
# this migration, so the code it replaces still accepts it after a rollback.
class ReplaceRetiredWidgetThemes < ActiveRecord::Migration[7.2]
  THEMES = %w[friendly calm civic].freeze

  def up
    return if Apartment::Tenant.current == 'public'

    app_config = AppConfiguration.instance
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
