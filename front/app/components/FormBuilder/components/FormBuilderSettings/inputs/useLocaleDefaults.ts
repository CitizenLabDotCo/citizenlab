import { Multiloc } from 'typings';

import useAppConfigurationLocales from 'hooks/useAppConfigurationLocales';

// Gives every platform locale a value, so the locale switcher can show which
// locales are still empty.
const useLocaleDefaults = () => {
  const locales = useAppConfigurationLocales();
  if (!locales) return undefined;

  const withDefaults = (multiloc: Multiloc | null | undefined): Multiloc => ({
    ...Object.fromEntries(locales.map((locale) => [locale, ''])),
    ...multiloc,
  });
  return { locales, withDefaults };
};

export default useLocaleDefaults;
