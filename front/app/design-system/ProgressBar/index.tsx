import React from 'react';

import { Label, ProgressBar as AriaProgressBar } from 'react-aria-components';

import styles from './ProgressBar.module.css';
import '../tokens.css';

type Props = {
  // What is going on, under the bar, e.g. "Tagging 124 ideas…".
  label: string;
  // Between 0 and 1.
  value: number;
};

// How far a background task has come, in a card.
const ProgressBar = ({ label, value }: Props) => {
  const percent = Math.min(Math.max(value, 0), 1) * 100;

  return (
    <AriaProgressBar className={styles.progress} value={percent}>
      <span className={styles.track}>
        <span className={styles.fill} style={{ width: `${percent}%` }} />
      </span>
      <Label className={styles.label}>{label}</Label>
    </AriaProgressBar>
  );
};

export default ProgressBar;
