import React, { ReactNode, RefCallback, useContext } from 'react';

import { Multiloc, SupportedLocale } from 'typings';

import TextField from 'design-system/TextField';
import TranslatedField from 'design-system/TranslatedField';

import { appLocalePairs } from 'containers/App/constants';

import hasText from './hasText';
import LanguageButtonContext from './LanguageButtonContext';
import LocaleSwitcher from './LocaleSwitcher';
import styles from './MultilocFields.module.css';
import useSelectedLocale from './useSelectedLocale';
import 'design-system/tokens.css';

type LabelProps =
  | { label: string; labelTooltip?: string; 'aria-label'?: undefined }
  // Without a visible label (a title) the field needs an aria-label.
  | { label?: undefined; labelTooltip?: undefined; 'aria-label': string };

type Props = LabelProps & {
  id?: string;
  description?: ReactNode;
  placeholder?: string;
  // Names the language picked inside the field, e.g. "Add a title in Français".
  placeholderInLanguage?: (language: string) => string;
  valueMultiloc: Multiloc | null | undefined;
  onChange: (valueMultiloc: Multiloc, locale: SupportedLocale) => void;
  onBlur?: () => void;
  autoFocus?: boolean;
  inputRef?: RefCallback<HTMLInputElement>;
  errorMessage?: ReactNode;
  size?: 32;
  // Typing stops at the limit, and the count shows under the field.
  maxCharCount?: number;
};

// A multilingual text field. In the new back office it picks its language
// inside the field; elsewhere the locale switcher sits above it.
const MultilocTextField = (props: Props) => {
  const redesigned = useContext(LanguageButtonContext);
  const {
    id,
    label,
    labelTooltip,
    'aria-label': ariaLabel,
    description,
    placeholder,
    placeholderInLanguage,
    valueMultiloc,
    onChange,
    onBlur,
    autoFocus,
    inputRef,
    errorMessage,
    size,
    maxCharCount,
  } = props;
  const { locales, selectedLocale, setSelectedLocale } = useSelectedLocale();

  if (!selectedLocale) return null;

  const value = valueMultiloc?.[selectedLocale] ?? '';

  const handleChange = (newValue: string) => {
    if (maxCharCount !== undefined && newValue.length > maxCharCount) return;
    onChange({ ...valueMultiloc, [selectedLocale]: newValue }, selectedLocale);
  };

  const help =
    maxCharCount === undefined ? (
      description
    ) : (
      <>
        {description && <span className={styles.block}>{description}</span>}
        {`${value.length}/${maxCharCount}`}
      </>
    );

  if (redesigned) {
    const translated = {
      id,
      value,
      onChange: handleChange,
      onBlur,
      autoFocus,
      inputRef,
      placeholder:
        placeholderInLanguage && locales.length > 1
          ? placeholderInLanguage(appLocalePairs[selectedLocale])
          : placeholder,
      description: help,
      errorMessage,
      languages: locales.map((option) => ({
        id: option,
        name: appLocalePairs[option],
        done: hasText(valueMultiloc?.[option]),
      })),
      selectedLanguage: selectedLocale,
      onLanguageChange: (id: string) =>
        setSelectedLocale(locales.find((option) => option === id)),
      hasText: locales.some((option) => hasText(valueMultiloc?.[option])),
    };

    return label === undefined ? (
      <TranslatedField aria-label={ariaLabel} {...translated} />
    ) : (
      <TranslatedField
        label={label}
        labelTooltip={labelTooltip}
        {...translated}
      />
    );
  }

  const field =
    label === undefined ? (
      <TextField
        id={id}
        aria-label={ariaLabel}
        description={help}
        placeholder={placeholder}
        value={value}
        onChange={handleChange}
        onBlur={onBlur}
        inputRef={inputRef}
        isInvalid={!!errorMessage}
        errorMessage={errorMessage}
        size={size}
      />
    ) : (
      <TextField
        id={id}
        label={label}
        labelTooltip={labelTooltip}
        description={help}
        placeholder={placeholder}
        value={value}
        onChange={handleChange}
        onBlur={onBlur}
        inputRef={inputRef}
        isInvalid={!!errorMessage}
        errorMessage={errorMessage}
        size={size}
      />
    );

  return (
    <div className={styles.field}>
      {locales.length > 1 && (
        <div className={styles.localeRow}>
          <LocaleSwitcher
            aria-label={label === undefined ? ariaLabel : label}
            locales={locales}
            selectedLocale={selectedLocale}
            onChange={setSelectedLocale}
            valueMultiloc={valueMultiloc}
          />
        </div>
      )}
      {field}
    </div>
  );
};

export default MultilocTextField;
