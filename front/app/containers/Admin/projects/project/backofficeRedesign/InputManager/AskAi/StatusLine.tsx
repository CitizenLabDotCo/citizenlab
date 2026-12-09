import React from 'react';

import UnstyledButton from 'design-system/UnstyledButton';

import styles from './AskAi.module.css';

interface Props {
  message?: string;
  action: { label: string; onPress: () => void };
}

// A line under an answer that says what happened and what to do, such as
// "2 new ideas since this answer · Update answer".
const StatusLine = ({ message, action }: Props) => (
  <div className={styles.statusLine} role="status">
    {message && <p className={styles.statusMessage}>{message}</p>}
    <UnstyledButton className={styles.statusAction} onPress={action.onPress}>
      {action.label}
    </UnstyledButton>
  </div>
);

export default StatusLine;
