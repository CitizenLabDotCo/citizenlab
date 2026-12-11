import { Multiloc, SupportedLocale } from 'typings';

import { TranslationLanguage } from 'design-system/TranslatedField';

import { appLocalePairs } from 'containers/App/constants';

import hasText from './hasText';

const toLanguages = (
  locales: SupportedLocale[],
  valueMultiloc: Multiloc | null | undefined
): TranslationLanguage[] =>
  locales.map((locale) => ({
    id: locale,
    name: appLocalePairs[locale],
    // The full locale, as the old locale switcher shows it, e.g. "nl-NL".
    code: locale,
    done: hasText(valueMultiloc?.[locale]),
  }));

export default toLanguages;
