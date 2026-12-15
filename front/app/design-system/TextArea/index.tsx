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

type LabelProps =
  | { label: ReactNode; 'aria-label'?: undefined }
  // Without a visible label (a card already says what the field holds) it
  // needs an aria-label.
  | { label?: undefined; 'aria-label': string };

type TextAreaProps = LabelProps & {
  value?: string;
  onChange?: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  errorMessage?: ReactNode;
  isInvalid?: boolean;
  id?: string;
  // For a form library that focuses the first invalid field.
  inputRef?: RefCallback<HTMLTextAreaElement>;
  // The lines it shows at least, instead of the 76 px default.
  rows?: number;
  // Medium weight, for a title.
  isStrong?: boolean;
};

const TextArea = ({
  label,
  'aria-label': ariaLabel,
  value,
  onChange,
  onBlur,
  placeholder,
  errorMessage,
  isInvalid,
  id,
  inputRef,
  rows,
  isStrong = false,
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
      aria-label={ariaLabel}
    >
      {label !== undefined && <FieldLabel>{label}</FieldLabel>}
      <div className={fieldStyles.control}>
        <AriaTextArea
          ref={setRef}
          className={[
            styles.textArea,
            rows !== undefined && styles.rows,
            isStrong && styles.strong,
          ]
            .filter(Boolean)
            .join(' ')}
          placeholder={placeholder}
          rows={rows}
        />
        <FieldHelp errorMessage={errorMessage} />
      </div>
    </AriaTextField>
  );
};

export default TextArea;
