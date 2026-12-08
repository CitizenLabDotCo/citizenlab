import React from 'react';

import Icon from '../Icon';
import { SpinnerGraphic } from '../Spinner';
import UnstyledButton from '../UnstyledButton';

import styles from './FileChip.module.css';
import '../tokens.css';

type Props = {
  name: string;
  // Uploading keeps the DS spinner: uploading is not the assistant at work.
  state: 'uploading' | 'ready' | 'error';
  // After the name: "Uploading…", the size, or why the file can't be sent.
  detail: string;
  // Names the remove button, e.g. "Remove plan.pdf".
  removeLabel: string;
  onRemove: () => void;
};

// A file in a chat composer, waiting to be sent with the next message.
const FileChip = ({ name, state, detail, removeLabel, onRemove }: Props) => (
  <span className={styles.chip} data-state={state} title={name}>
    {state === 'uploading' ? (
      <SpinnerGraphic />
    ) : (
      <Icon name="file-16" className={styles.icon} />
    )}
    <span className={styles.name}>{name}</span>
    <span
      className={styles.detail}
      role={state === 'error' ? 'alert' : undefined}
    >
      {detail}
    </span>
    <UnstyledButton
      className={styles.remove}
      aria-label={removeLabel}
      onPress={onRemove}
    >
      <Icon name="x-14" />
    </UnstyledButton>
  </span>
);

export default FileChip;
