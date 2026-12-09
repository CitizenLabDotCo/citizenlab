import React from 'react';

import UnstyledButton from 'design-system/UnstyledButton';

import styles from './IdeaTable.module.css';
import 'design-system/tokens.css';

interface Props {
  title: string;
  onOpen: () => void;
}

// The row's title as a button, for rows that don't open on their own.
// React Aria stops the press here, so a row action doesn't run twice.
// A title cut short shows in full on hover, like a tag's name.
const RowTitleButton = ({ title, onOpen }: Props) => (
  <UnstyledButton className={styles.titleButton} onPress={onOpen}>
    <span title={title}>{title}</span>
  </UnstyledButton>
);

export default RowTitleButton;
