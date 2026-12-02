import React from 'react';

import UnstyledButton from 'design-system/UnstyledButton';

import styles from './AskAi.module.css';
import useCitedInputTitle from './useCitedInputTitle';

interface Props {
  inputId: string;
  number: number;
  onOpen: () => void;
}

const SourceRow = ({ inputId, number, onOpen }: Props) => {
  const title = useCitedInputTitle(inputId, number);

  return (
    <li>
      <UnstyledButton className={styles.sourceRow} onPress={onOpen}>
        <span className={styles.sourceNumber}>{number}</span>
        <span className={styles.sourceTitle}>{title}</span>
      </UnstyledButton>
    </li>
  );
};

export default SourceRow;
