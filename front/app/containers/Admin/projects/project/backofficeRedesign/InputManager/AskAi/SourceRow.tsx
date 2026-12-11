import React from 'react';

import UnstyledButton from 'design-system/UnstyledButton';

import styles from './AskAi.module.css';
import useCitedInputTitle from './useCitedInputTitle';

interface Props {
  inputId: string;
  number: number;
  // Set when the input was deleted: the row stays, greyed, and does not open.
  deletedReason?: string;
  onOpen: () => void;
}

const SourceRow = ({ inputId, number, deletedReason, onOpen }: Props) => {
  const title = useCitedInputTitle(inputId, number);

  return (
    <li>
      <UnstyledButton
        className={styles.sourceRow}
        onPress={onOpen}
        disabledReason={deletedReason}
      >
        <span className={styles.sourceNumber}>{number}</span>
        <span className={styles.sourceTitle}>{deletedReason ?? title}</span>
      </UnstyledButton>
    </li>
  );
};

export default SourceRow;
