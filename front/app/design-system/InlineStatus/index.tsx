import React from 'react';

import Button from '../Button';

import styles from './InlineStatus.module.css';
import '../tokens.css';

type Props = {
  message: string;
  // The one thing to do about it, such as Try again or Undo.
  action?: { label: string; onPress: () => void };
};

// A one-line notice where something happened, with at most one action. Not a
// banner and not a toast: a failure reads in the place it failed, in the
// normal text colour.
const InlineStatus = ({ message, action }: Props) => (
  <div className={styles.inlineStatus} role="status">
    <p className={styles.message}>{message}</p>
    {action && (
      <span className={styles.action}>
        <Button variant="quiet" size={28} onPress={action.onPress}>
          {action.label}
        </Button>
      </span>
    )}
  </div>
);

export default InlineStatus;
