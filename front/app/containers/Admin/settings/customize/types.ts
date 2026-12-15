import { IAppConfigurationSettingsCore } from 'api/app_configuration/types';

// The colours as currently edited: unsaved changes over the saved settings.
export type BrandingColors = Pick<
  IAppConfigurationSettingsCore,
  'color_main' | 'color_secondary' | 'color_text'
>;
