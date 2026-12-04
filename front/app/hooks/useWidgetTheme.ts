import { IAppConfigurationSettings } from 'api/app_configuration/types';
import useAppConfiguration from 'api/app_configuration/useAppConfiguration';

export type WidgetTheme = NonNullable<
  IAppConfigurationSettings['themed_widgets']
>['widget_theme'];

// A record, not a list, so the compiler flags a theme added to the type but not here.
const WIDGET_THEMES: Record<WidgetTheme, true> = {
  editorial: true,
  friendly: true,
  magazine: true,
};

const isWidgetTheme = (value: unknown): value is WidgetTheme =>
  typeof value === 'string' &&
  Object.prototype.hasOwnProperty.call(WIDGET_THEMES, value);

// The settings are read untyped at runtime: a missing key or a theme this front end does not
// know must not break a page that holds a themed widget.
export const toWidgetTheme = (value: unknown): WidgetTheme =>
  isWidgetTheme(value) ? value : 'editorial';

const useWidgetTheme = (): WidgetTheme => {
  const { data: appConfiguration } = useAppConfiguration();

  return toWidgetTheme(
    appConfiguration?.data.attributes.settings.themed_widgets?.widget_theme
  );
};

export default useWidgetTheme;
