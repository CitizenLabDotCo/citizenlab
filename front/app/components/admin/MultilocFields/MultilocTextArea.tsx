import React, { ReactNode, RefCallback, useContext } from 'react';

import { Multiloc, SupportedLocale } from 'typings';

import TextArea from 'design-system/TextArea';
import TranslatedTextArea from 'design-system/TranslatedTextArea';

import { appLocalePairs } from 'containers/App/constants';

import hasText from './hasText';
import LanguageButtonContext from './LanguageButtonContext';
import LocaleSwitcher from './LocaleSwitcher';
import styles from './MultilocFields.module.css';
import useSelectedLocale from './useSelectedLocale';
import 'design-system/tokens.css';

interface Props {
  id?: string;
  label: string;
  placeholder?: string;
  valueMultiloc: Multiloc | null | undefined;
  onChange: (valueMultiloc: Multiloc, locale: SupportedLocale) => void;
  onBlur?: () => void;
  inputRef?: RefCallback<HTMLTextAreaElement>;
  errorMessage?: ReactNode;
}

// A multilingual plain text area. In the new back office its language picker
// and count sit in a bar above the text; elsewhere the locale switcher sits
// above the field.
const MultilocTextArea = ({
  id,
  label,
  placeholder,
  valueMultiloc,
  onChange,
  onBlur,
  inputRef,
  errorMessage,
}: Props) => {
  const redesigned = useContext(LanguageButtonContext);
  const { locales, selectedLocale, setSelectedLocale } = useSelectedLocale();

  if (!selectedLocale) return null;

  const value = valueMultiloc?.[selectedLocale] ?? '';
  const handleChange = (newValue: string) =>
    onChange({ ...valueMultiloc, [selectedLocale]: newValue }, selectedLocale);

  if (redesigned) {
    return (
      <TranslatedTextArea
        id={id}
        label={label}
        placeholder={placeholder}
        value={value}
        onChange={handleChange}
        onBlur={onBlur}
        inputRef={inputRef}
        errorMessage={errorMessage}
        languages={locales.map((locale) => ({
          id: locale,
          name: appLocalePairs[locale],
          done: hasText(valueMultiloc?.[locale]),
        }))}
        selectedLanguage={selectedLocale}
        onLanguageChange={(languageId) =>
          setSelectedLocale(locales.find((locale) => locale === languageId))
        }
        hasText={locales.some((locale) => hasText(valueMultiloc?.[locale]))}
      />
    );
  }

  return (
    <div className={styles.field}>
      {locales.length > 1 && (
        <div className={styles.localeRow}>
          <LocaleSwitcher
            aria-label={label}
            locales={locales}
            selectedLocale={selectedLocale}
            onChange={setSelectedLocale}
            valueMultiloc={valueMultiloc}
          />
        </div>
      )}
      <TextArea
        id={id}
        label={label}
        placeholder={placeholder}
        value={value}
        onChange={handleChange}
        onBlur={onBlur}
        inputRef={inputRef}
        isInvalid={!!errorMessage}
        errorMessage={errorMessage}
      />
    </div>
  );
};

export default MultilocTextArea;
