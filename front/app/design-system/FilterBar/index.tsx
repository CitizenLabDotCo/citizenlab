import React, { ReactNode } from 'react';

import { Button as AriaButton } from 'react-aria-components';

import { FormattedMessage } from 'utils/cl-intl';

import styles from './FilterBar.module.css';
import messages from './messages';
import '../tokens.css';

export { default as FilterChip } from './FilterChip';

type FilterBarProps = {
  // FilterChips.
  children?: ReactNode;
  onClear: () => void;
};

// The active filters of a list, in a band under its toolbar, and Clear.
const FilterBar = ({ children, onClear }: FilterBarProps) => (
  <div className={styles.filterBar}>
    {children}
    <span className={styles.spacer} />
    <AriaButton className={styles.clear} onPress={onClear}>
      <FormattedMessage {...messages.clear} />
    </AriaButton>
  </div>
);

export default FilterBar;
