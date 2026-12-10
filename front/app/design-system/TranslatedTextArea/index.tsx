import React, { ReactNode, RefCallback } from 'react';

import {
  TextArea as AriaTextArea,
  TextField as AriaTextField,
} from 'react-aria-components';

import { FieldHelp, FieldLabel, fieldStyles } from '../Field';
import TextArea from '../TextArea';
import useFitToContent from '../TextArea/useFitToContent';
import inputStyles from '../TextField/input.module.css';
import { TranslationLanguage } from '../TranslatedField/types';

import TranslatedFrame from './TranslatedFrame';
import styles from './TranslatedTextArea.module.css';
import '../tokens.css';

export { TranslatedFrame };

type Props = {
  label: string;
  id?: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  errorMessage?: ReactNode;
  inputRef?: RefCallback<HTMLTextAreaElement>;
  languages: TranslationLanguage[];
  selectedLanguage: string;
  onLanguageChange: (id: string) => void;
  // Some language has text, so the count is no longer grey.
  hasText: boolean;
};

// A plain long text that is translated: the language picker and the count of
// languages done sit in a bar above the text. A platform with one language
// gets a plain text area.
const TranslatedTextArea = ({
  label,
  id,
  value,
  onChange,
  onBlur,
  placeholder,
  errorMessage,
  inputRef,
  languages,
  selectedLanguage,
  onLanguageChange,
  hasText,
}: Props) => {
  const { fit, setRef } = useFitToContent(value, inputRef);

  if (languages.length < 2) {
    return (
      <TextArea
        label={label}
        id={id}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        placeholder={placeholder}
        errorMessage={errorMessage}
        isInvalid={!!errorMessage}
        inputRef={inputRef}
      />
    );
  }

  return (
    <AriaTextField
      className={inputStyles.field}
      id={id}
      value={value}
      onChange={(newValue) => {
        fit();
        onChange(newValue);
      }}
      onBlur={onBlur}
      isInvalid={!!errorMessage}
    >
      <FieldLabel>{label}</FieldLabel>
      <div className={fieldStyles.control}>
        <TranslatedFrame
          aria-label={label}
          languages={languages}
          selectedLanguage={selectedLanguage}
          onLanguageChange={onLanguageChange}
          hasText={hasText}
          isInvalid={!!errorMessage}
        >
          <AriaTextArea
            ref={setRef}
            className={styles.textArea}
            placeholder={placeholder}
          />
        </TranslatedFrame>
        <FieldHelp errorMessage={errorMessage} />
      </div>
    </AriaTextField>
  );
};

export default TranslatedTextArea;
