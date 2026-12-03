import { Multiloc, SupportedLocale } from 'typings';

import { TranslationLanguage } from 'design-system/TranslatedField';

import { appLocalePairs } from 'containers/App/constants';
import { getSelectedLocale as shortCode } from 'containers/MainHeader/Components/LanguageSelector/utils';

import hasText from './hasText';

// The picker shows the short code of the front office's language picker, e.g.
// "NL". Two variants of one language keep their region, e.g. "NL-BE" and "NL-NL".
const pickerCode = (locale: SupportedLocale, locales: SupportedLocale[]) => {
  const code = shortCode(locale);
  const shared = locales.some(
    (other) => other !== locale && shortCode(other) === code
  );

  return shared ? locale.toUpperCase() : code;
};

const toLanguages = (
  locales: SupportedLocale[],
  valueMultiloc: Multiloc | null | undefined
): TranslationLanguage[] =>
  locales.map((locale) => ({
    id: locale,
    name: appLocalePairs[locale],
    code: pickerCode(locale, locales),
    done: hasText(valueMultiloc?.[locale]),
  }));

export default toLanguages;
