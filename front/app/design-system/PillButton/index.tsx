import React, { ReactNode } from 'react';

import { Button as AriaButton } from 'react-aria-components';

import Icon from '../Icon';
import { SpinnerGraphic } from '../Spinner';

import styles from './PillButton.module.css';
import '../tokens.css';

type Props = {
  // The current value.
  children: ReactNode;
  // While a change saves, the spinner takes the chevron's place.
  isPending?: boolean;
  // 22: Small strong with a larger, quieter chevron, as a side panel's
  // property rows draw it.
  size?: 20 | 22;
  'aria-label'?: string;
  'aria-describedby'?: string;
};

// The library's Pill picker trigger: a grey pill with the value and a chevron,
// never a Button or a Select. Put it in a MenuTrigger with its Menu.
const PillButton = ({
  children,
  isPending = false,
  size = 20,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
}: Props) => (
  <AriaButton
    className={size === 22 ? `${styles.pill} ${styles.size22}` : styles.pill}
    isPending={isPending}
    aria-label={ariaLabel}
    aria-describedby={ariaDescribedBy}
  >
    <span className={styles.label}>{children}</span>
    {isPending ? (
      <SpinnerGraphic tone="accent" />
    ) : (
      <Icon
        name={size === 22 ? 'chevron-down-16' : 'chevron-down-12'}
        className={styles.chevron}
      />
    )}
  </AriaButton>
);

export default PillButton;
