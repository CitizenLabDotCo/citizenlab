import React from 'react';

import AiLoader from '../AiLoader';
import Icon from '../Icon';
import Tooltip from '../Tooltip';
import UnstyledButton from '../UnstyledButton';

import styles from './ChatTab.module.css';
import '../tokens.css';

type Props = {
  title: string;
  onPress: () => void;
  // The chat on screen.
  isCurrent?: boolean;
  // Its answer is coming, e.g. "Answering".
  busyLabel?: string;
  // An answer finished while the user looked elsewhere, e.g. "New answer".
  unreadLabel?: string;
  // Names the × and is its tooltip, e.g. "Close. The chat stays in your chats".
  closeLabel: string;
  onClose: () => void;
};

// One open chat in the bottom strip. A title that fits shows whole; a longer
// one fades out at the end instead of ending in "…".
const ChatTab = ({
  title,
  onPress,
  isCurrent = false,
  busyLabel,
  unreadLabel,
  closeLabel,
  onClose,
}: Props) => (
  <div className={styles.tab} data-current={isCurrent || undefined}>
    <UnstyledButton
      className={styles.open}
      onPress={onPress}
      aria-pressed={isCurrent}
    >
      {busyLabel && (
        <span className={styles.status} role="img" aria-label={busyLabel}>
          <AiLoader />
        </span>
      )}
      <span className={styles.title}>{title}</span>
      {unreadLabel && !busyLabel && (
        <span className={styles.dot} role="img" aria-label={unreadLabel} />
      )}
    </UnstyledButton>
    <Tooltip content={closeLabel}>
      <UnstyledButton
        className={styles.close}
        onPress={onClose}
        aria-label={closeLabel}
      >
        <Icon name="x-14" />
      </UnstyledButton>
    </Tooltip>
  </div>
);

export default ChatTab;
