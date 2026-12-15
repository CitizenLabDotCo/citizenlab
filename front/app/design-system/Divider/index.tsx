import React from 'react';

import { Separator } from 'react-aria-components';

import styles from './Divider.module.css';
import '../tokens.css';

type DividerProps = {
  // Vertical: a 20-high line between groups of toolbar buttons.
  orientation?: 'horizontal' | 'vertical';
};

const Divider = ({ orientation = 'horizontal' }: DividerProps) => (
  <Separator
    orientation={orientation}
    className={orientation === 'vertical' ? styles.vertical : styles.divider}
  />
);

export default Divider;
