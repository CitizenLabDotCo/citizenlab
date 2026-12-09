import React from 'react';

import Icon from '../Icon';
import UnstyledButton from '../UnstyledButton';

import styles from './ScopeChip.module.css';
import '../tokens.css';

type Props = {
  // What the AI reads, e.g. "18 of 124 ideas" or "3 selected ideas".
  value: string;
  // The phase it reads from, shown after a "·".
  phase: string;
};

// The chip in the AI message box that says what the AI will read. Put it in a
// MenuTrigger: the menu changes the scope.
const ScopeChip = ({ value, phase }: Props) => (
  <UnstyledButton className={styles.chip}>
    <Icon name="card-text-14" className={styles.icon} />
    <span className={styles.value}>{value}</span>
    <span className={styles.phase}>· {phase}</span>
    <Icon name="chevron-down-12" className={styles.chevron} />
  </UnstyledButton>
);

export default ScopeChip;
