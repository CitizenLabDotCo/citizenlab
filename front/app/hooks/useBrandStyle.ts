import { IAppConfigurationSettings } from 'api/app_configuration/types';
import useAppConfiguration from 'api/app_configuration/useAppConfiguration';

export type BrandStyle = NonNullable<
  IAppConfigurationSettings['block_library']
>['brand_style'];

// A record, not a list, so the compiler flags a style added to the type but not here.
const BRAND_STYLES: Record<BrandStyle, true> = {
  editorial: true,
  friendly: true,
  magazine: true,
};

const isBrandStyle = (value: unknown): value is BrandStyle =>
  typeof value === 'string' &&
  Object.prototype.hasOwnProperty.call(BRAND_STYLES, value);

// The settings are read untyped at runtime: a missing key or a style this front end does not
// know must not break a page that holds a Library block.
export const toBrandStyle = (value: unknown): BrandStyle =>
  isBrandStyle(value) ? value : 'editorial';

const useBrandStyle = (): BrandStyle => {
  const { data: appConfiguration } = useAppConfiguration();

  return toBrandStyle(
    appConfiguration?.data.attributes.settings.block_library?.brand_style
  );
};

export default useBrandStyle;
