import React, { ReactNode } from 'react';

import Tooltip from '../Tooltip';
import UnstyledButton from '../UnstyledButton';

import styles from './ReferenceChip.module.css';
import '../tokens.css';

type Props = {
  // The source's number in the answer.
  children: number;
  // What a press does, e.g. "Open source 2".
  'aria-label': string;
  // Shown on hover and focus, e.g. the source's title.
  tooltip: ReactNode;
  onPress: () => void;
  // The source open on screen.
  isCurrent?: boolean;
  // The source was deleted after the answer was made: the chip stays in
  // place but does not open, and its tooltip says why.
  deletedReason?: string;
};

// A numbered source inside an AI answer.
const ReferenceChip = ({
  children,
  'aria-label': ariaLabel,
  tooltip,
  onPress,
  isCurrent = false,
  deletedReason,
}: Props) => {
  if (deletedReason) {
    return (
      <span className={styles.wrapper} data-deleted>
        <UnstyledButton
          className={styles.chip}
          aria-label={ariaLabel}
          disabledReason={deletedReason}
        >
          {children}
        </UnstyledButton>
      </span>
    );
  }

  return (
    <span className={styles.wrapper} data-current={isCurrent || undefined}>
      <Tooltip content={tooltip}>
        <UnstyledButton
          className={styles.chip}
          aria-label={ariaLabel}
          onPress={onPress}
        >
          {children}
        </UnstyledButton>
      </Tooltip>
    </span>
  );
};

export default ReferenceChip;
