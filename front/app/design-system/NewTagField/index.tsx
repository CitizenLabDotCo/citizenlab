import React from 'react';

import Button from '../Button';
import TextField from '../TextField';

import styles from './NewTagField.module.css';
import '../tokens.css';

type Props = {
  // Names the field and the + button, e.g. "Add tag".
  label: string;
  value: string;
  onChange: (value: string) => void;
  onAdd: () => void;
  // Why the name can't be added, e.g. a taken name. Marks the field invalid.
  errorMessage?: string;
  isPending?: boolean;
};

// Adds a tag under a tag list: a name field and a + button. Enter adds too.
const NewTagField = ({
  label,
  value,
  onChange,
  onAdd,
  errorMessage,
  isPending = false,
}: Props) => (
  <form
    className={styles.form}
    onSubmit={(event) => {
      event.preventDefault();
      if (value.trim()) onAdd();
    }}
  >
    <div className={styles.field}>
      <TextField
        aria-label={label}
        placeholder={label}
        size={32}
        value={value}
        onChange={onChange}
        isInvalid={!!errorMessage}
        errorMessage={errorMessage}
      />
    </div>
    <Button
      type="submit"
      variant="secondary"
      size={32}
      icon="plus-16"
      aria-label={label}
      isDisabled={!value.trim()}
      isPending={isPending}
    />
  </form>
);

export default NewTagField;
