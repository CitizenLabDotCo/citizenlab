import React, { ReactNode } from 'react';

import {
  Key,
  ToggleButtonGroup as AriaToggleButtonGroup,
} from 'react-aria-components';

import ShapeContext from './ShapeContext';
import styles from './ToggleButtonGroup.module.css';
import '../tokens.css';

type ToggleButtonGroupProps = {
  // Two or three design-system ToggleButtons, each with an id.
  children: ReactNode;
  'aria-label': string;
  selectedKeys: Iterable<Key>;
  onSelectionChange: (keys: Set<Key>) => void;
  // `square`: a white 32-high box with radius 6, as a list toolbar's view
  // switch; the selected button is filled grey.
  shape?: 'pill' | 'square';
};

const ToggleButtonGroup = ({
  children,
  'aria-label': ariaLabel,
  selectedKeys,
  onSelectionChange,
  shape = 'pill',
}: ToggleButtonGroupProps) => (
  <AriaToggleButtonGroup
    className={
      shape === 'square' ? `${styles.group} ${styles.square}` : styles.group
    }
    selectionMode="single"
    disallowEmptySelection
    selectedKeys={selectedKeys}
    onSelectionChange={onSelectionChange}
    aria-label={ariaLabel}
  >
    <ShapeContext.Provider value={shape}>{children}</ShapeContext.Provider>
  </AriaToggleButtonGroup>
);

export default ToggleButtonGroup;
