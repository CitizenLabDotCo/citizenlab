import React from 'react';

import Icon from '../Icon';

import styles from './LockedLine.module.css';
import '../tokens.css';

type Props = {
  // What the plan lacks and who can add it.
  children: string;
};

// A feature the plan does not include, said in the place the feature would be.
const LockedLine = ({ children }: Props) => (
  <p className={styles.lockedLine}>
    <Icon name="lock-16" className={styles.icon} />
    {children}
  </p>
);

export default LockedLine;
