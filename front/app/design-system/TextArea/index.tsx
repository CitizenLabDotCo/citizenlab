import React, { ReactNode, RefCallback } from 'react';

import {
  TextArea as AriaTextArea,
  TextField as AriaTextField,
} from 'react-aria-components';

import { FieldHelp, FieldLabel, fieldStyles } from '../Field';
import inputStyles from '../TextField/input.module.css';

import styles from './TextArea.module.css';
import useFitToContent from './useFitToContent';
import '../tokens.css';

type TextAreaProps = {
  label: ReactNode;
  value?: string;
  onChange?: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  errorMessage?: ReactNode;
  isInvalid?: boolean;
  id?: string;
  // For a form library that focuses the first invalid field.
  inputRef?: RefCallback<HTMLTextAreaElement>;
};

const TextArea = ({
  label,
  value,
  onChange,
  onBlur,
  placeholder,
  errorMessage,
  isInvalid,
  id,
  inputRef,
}: TextAreaProps) => {
  const { fit, setRef } = useFitToContent(value, inputRef);

  const handleChange = (newValue: string) => {
    fit();
    onChange?.(newValue);
  };

  return (
    <AriaTextField
      className={inputStyles.field}
      value={value}
      onChange={handleChange}
      onBlur={onBlur}
      isInvalid={isInvalid}
      id={id}
    >
      <FieldLabel>{label}</FieldLabel>
      <div className={fieldStyles.control}>
        <AriaTextArea
          ref={setRef}
          className={styles.textArea}
          placeholder={placeholder}
        />
        <FieldHelp errorMessage={errorMessage} />
      </div>
    </AriaTextField>
  );
};

export default TextArea;
