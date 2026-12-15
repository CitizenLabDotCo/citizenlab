import React, { KeyboardEvent, useRef, useState } from 'react';

import { Input } from 'react-aria-components';

import styles from './RenameField.module.css';
import '../tokens.css';

type Props = {
  // Names the field, e.g. "Chat name".
  'aria-label': string;
  // The current name, selected when the field opens.
  defaultValue: string;
  maxLength?: number;
  // Enter or leaving the field. An empty name keeps the old one: onCancel.
  onSave: (name: string) => void;
  // Esc.
  onCancel: () => void;
};

// A name edited in place, such as a chat's in the panel header: it opens
// with the name selected and closes when saved or cancelled.
const RenameField = ({
  'aria-label': ariaLabel,
  defaultValue,
  maxLength,
  onSave,
  onCancel,
}: Props) => {
  const [value, setValue] = useState(defaultValue);
  // Enter and Esc end the edit before the blur that follows them.
  const isDone = useRef(false);

  const finish = (save: boolean) => {
    if (isDone.current) return;
    isDone.current = true;

    const name = value.trim();
    if (save && name && name !== defaultValue) {
      onSave(name);
    } else {
      onCancel();
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') finish(true);
    if (event.key === 'Escape') {
      // Esc ends the edit, not the panel or popover around it.
      event.stopPropagation();
      finish(false);
    }
  };

  return (
    <Input
      className={styles.field}
      aria-label={ariaLabel}
      value={value}
      maxLength={maxLength}
      onChange={(event) => setValue(event.target.value)}
      onKeyDown={handleKeyDown}
      onBlur={() => finish(true)}
      onFocus={(event) => event.target.select()}
      autoFocus
    />
  );
};

export default RenameField;
