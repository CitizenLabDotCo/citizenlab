import React, { ReactNode, RefCallback, useContext } from 'react';

import { Multiloc, SupportedLocale } from 'typings';

import { InCardContext } from 'design-system/Field';
import { LanguageCount, LanguagePicker } from 'design-system/TranslatedField';

import { appLocalePairs } from 'containers/App/constants';

import LanguageButtonContext from './LanguageButtonContext';
import LocaleSwitcher from './LocaleSwitcher';
import styles from './MultilocFields.module.css';
import RichTextField from './RichTextField';
import toLanguages from './toLanguages';
import useSelectedLocale from './useSelectedLocale';
import 'design-system/tokens.css';

interface Props {
  id: string;
  // Shown on the left of the locale switcher. It can hold more than words
  // (badges, a tooltip), so the editor and the switcher take aria-label.
  label?: ReactNode;
  'aria-label': string;
  placeholder?: string;
  // Names the language picked in the toolbar, e.g. "Add a description in Français".
  placeholderInLanguage?: (language: string) => string;
  valueMultiloc: Multiloc | null | undefined;
  onChange: (valueMultiloc: Multiloc, locale: SupportedLocale) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  // Gets the editing element, e.g. for a form library that focuses the first invalid field.
  editorRef?: RefCallback<HTMLElement>;
  errorMessage?: ReactNode;
  noImages?: boolean;
  noVideos?: boolean;
  noLinks?: boolean;
  noAlign?: boolean;
  limitedTextFormatting?: boolean;
  compactToolbar?: boolean;
  withCTAButton?: boolean;
}

// A multilingual rich text field. In the new back office the language picker
// opens the editor's toolbar and the count of languages done closes it;
// elsewhere the label and the locale switcher share a row above the editor.
const MultilocRichTextField = ({
  id,
  label,
  'aria-label': ariaLabel,
  placeholder,
  placeholderInLanguage,
  valueMultiloc,
  onChange,
  onFocus,
  onBlur,
  editorRef,
  errorMessage,
  noImages,
  noVideos,
  noLinks,
  noAlign,
  limitedTextFormatting,
  compactToolbar,
  withCTAButton,
}: Props) => {
  const redesigned = useContext(LanguageButtonContext);
  const inCard = useContext(InCardContext);
  const { locales, selectedLocale, setSelectedLocale } = useSelectedLocale();

  if (!selectedLocale) return null;

  const errorId = `${id}-error`;
  const inToolbar = redesigned && locales.length > 1;
  const switcherAbove = !redesigned && locales.length > 1;

  const languages = toLanguages(locales, valueMultiloc);

  return (
    <div id={id} className={styles.field}>
      {(label !== undefined || switcherAbove) && (
        <div
          className={label === undefined ? styles.localeRow : styles.labelRow}
        >
          {label !== undefined && (
            <span className={inCard ? styles.labelInCard : styles.label}>
              {label}
            </span>
          )}
          {switcherAbove && (
            <LocaleSwitcher
              aria-label={ariaLabel}
              locales={locales}
              selectedLocale={selectedLocale}
              onChange={setSelectedLocale}
              valueMultiloc={valueMultiloc}
            />
          )}
        </div>
      )}
      <RichTextField
        id={`${id}-editor`}
        value={valueMultiloc?.[selectedLocale]}
        onChange={(html) =>
          onChange({ ...valueMultiloc, [selectedLocale]: html }, selectedLocale)
        }
        onFocus={onFocus}
        onBlur={onBlur}
        editorRef={editorRef}
        aria-label={ariaLabel}
        aria-describedby={errorMessage ? errorId : undefined}
        isInvalid={!!errorMessage}
        placeholder={
          inToolbar && placeholderInLanguage
            ? placeholderInLanguage(appLocalePairs[selectedLocale])
            : placeholder
        }
        noImages={noImages}
        noVideos={noVideos}
        noLinks={noLinks}
        noAlign={noAlign}
        limitedTextFormatting={limitedTextFormatting}
        compactToolbar={compactToolbar}
        withCTAButton={withCTAButton}
        toolbarStart={
          inToolbar && (
            <LanguagePicker
              variant="toolbar"
              aria-label={ariaLabel}
              languages={languages}
              selectedLanguage={selectedLocale}
              onLanguageChange={(languageId) =>
                setSelectedLocale(
                  locales.find((option) => option === languageId)
                )
              }
            />
          )
        }
        toolbarEnd={
          inToolbar && (
            <LanguageCount
              languages={languages}
              hasText={languages.some((language) => language.done)}
            />
          )
        }
      />
      {errorMessage && (
        <p id={errorId} className={styles.error}>
          {errorMessage}
        </p>
      )}
    </div>
  );
};

export default MultilocRichTextField;
