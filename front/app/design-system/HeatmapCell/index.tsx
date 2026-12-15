import React from 'react';

import Tooltip from '../Tooltip';
import UnstyledButton from '../UnstyledButton';

import styles from './HeatmapCell.module.css';
import '../tokens.css';

export type HeatmapLevel = 'above' | 'neutral' | 'below';

type Props = {
  count: number;
  // The change against the average, such as "+57%". Left out for a 0 cell,
  // which shows only its count.
  change?: string;
  // Above or below: clearly more or less than average. Neutral: no clear
  // difference.
  level: HeatmapLevel;
  // The cell a finding opened.
  isSelected?: boolean;
  // Names the cell for screen readers and is its tooltip: the finding the
  // cell stands for.
  'aria-label': string;
  // Left out, the cell can't be pressed, e.g. when it counts nothing.
  onPress?: () => void;
};

// One cell of a heatmap that compares groups of people.
const HeatmapCell = ({
  count,
  change,
  level,
  isSelected = false,
  'aria-label': ariaLabel,
  onPress,
}: Props) => {
  const className = [
    styles.heatmapCell,
    styles[level],
    isSelected && styles.selected,
  ]
    .filter(Boolean)
    .join(' ');
  const content = (
    <>
      <span className={styles.count}>{count}</span>
      {change && <span className={styles.change}>{change}</span>}
    </>
  );

  if (!onPress) {
    return (
      <div className={className} role="img" aria-label={ariaLabel}>
        {content}
      </div>
    );
  }

  return (
    <Tooltip content={ariaLabel}>
      <UnstyledButton
        className={`${className} ${styles.pressable}`}
        aria-label={ariaLabel}
        onPress={onPress}
      >
        {content}
      </UnstyledButton>
    </Tooltip>
  );
};

export default HeatmapCell;
