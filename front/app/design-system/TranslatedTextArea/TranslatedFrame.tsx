import React, { ReactNode } from 'react';

import LanguageCount from '../TranslatedField/LanguageCount';
import LanguagePicker from '../TranslatedField/LanguagePicker';
import { TranslationLanguage } from '../TranslatedField/types';

import styles from './TranslatedTextArea.module.css';
import '../tokens.css';

type Props = {
  // Names what the picker drives, e.g. "Official update".
  'aria-label': string;
  languages: TranslationLanguage[];
  selectedLanguage: string;
  onLanguageChange: (id: string) => void;
  // Some language has text, so the count is no longer grey.
  hasText: boolean;
  isInvalid?: boolean;
  // The borderless text box under the bar.
  children: ReactNode;
};

// The frame of a long text that is translated, like a translated editor
// without the formatting tools: a bar with the language picker and the count
// of languages done, the text under it.
const TranslatedFrame = ({
  'aria-label': ariaLabel,
  languages,
  selectedLanguage,
  onLanguageChange,
  hasText,
  isInvalid,
  children,
}: Props) => (
  <div className={styles.frame} data-invalid={isInvalid || undefined}>
    <div className={styles.bar}>
      <LanguagePicker
        variant="toolbar"
        aria-label={ariaLabel}
        languages={languages}
        selectedLanguage={selectedLanguage}
        onLanguageChange={onLanguageChange}
      />
      <LanguageCount languages={languages} hasText={hasText} />
    </div>
    {children}
  </div>
);

export default TranslatedFrame;
