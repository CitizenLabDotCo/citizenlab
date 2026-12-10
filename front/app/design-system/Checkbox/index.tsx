import React, { ReactNode } from 'react';

import { Checkbox as AriaCheckbox } from 'react-aria-components';

import Icon from '../Icon';

import styles from './Checkbox.module.css';
import '../tokens.css';

type LabelProps =
  // Show label: the label sits right of the box.
  | { children: ReactNode; 'aria-label'?: string; slot?: undefined }
  // Without a label (a list row) the box needs an aria-label.
  | { children?: undefined; 'aria-label': string; slot?: undefined }
  // A table's selection box: the table wires it up and names it by its row.
  | { slot: 'selection'; children?: undefined; 'aria-label'?: string };

type CheckboxProps = LabelProps & {
  // A menu row is a full-width labelled row in a menu or popover list.
  context?: 'form' | 'menu';
  isSelected?: boolean;
  // Some, not all, of what it selects is selected.
  isIndeterminate?: boolean;
  isDisabled?: boolean;
  onChange?: (isSelected: boolean) => void;
  'data-cy'?: string;
};

const Checkbox = ({
  children,
  context = 'form',
  isSelected,
  isIndeterminate,
  isDisabled,
  onChange,
  'aria-label': ariaLabel,
  'data-cy': dataCy,
  slot,
}: CheckboxProps) => (
  <AriaCheckbox
    className={context === 'menu' ? styles.menuRow : styles.checkbox}
    isSelected={isSelected}
    isIndeterminate={isIndeterminate}
    isDisabled={isDisabled}
    onChange={onChange}
    aria-label={ariaLabel}
    data-cy={dataCy}
    slot={slot}
  >
    <span className={styles.box}>
      <Icon name="check-14" className={styles.tick} />
      <span className={styles.dash} />
    </span>
    {children && <span className={styles.label}>{children}</span>}
  </AriaCheckbox>
);

export default Checkbox;
