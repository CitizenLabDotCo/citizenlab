import React from 'react';

import UnstyledButton from '../UnstyledButton';

import styles from './InlineStatus.module.css';
import '../tokens.css';

type Props = {
  message: string;
  // The one thing to do about it, such as Try again or Undo.
  action?: { label: string; onPress: () => void };
};

// A one-line notice where something happened, with at most one action right
// after it. Not a banner and not a toast: a failure reads in the place it
// failed.
const InlineStatus = ({ message, action }: Props) => (
  <div className={styles.inlineStatus} role="status">
    <p className={styles.message}>{message}</p>
    {action && (
      <UnstyledButton className={styles.action} onPress={action.onPress}>
        {action.label}
      </UnstyledButton>
    )}
  </div>
);

export default InlineStatus;
