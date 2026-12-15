import React from 'react';

import styles from './Switch.module.css';
import '../tokens.css';

type SwitchSize = 28 | 26;

// `selection`: on in the blue of a ticked checkbox, for a list of options
// that are each on or off, such as the channels a phase takes inputs from.
export type SwitchTone = 'neutral' | 'selection';

type Props = {
  size: SwitchSize;
  isSelected: boolean;
  isFocusVisible?: boolean;
  isDisabled?: boolean;
  tone?: SwitchTone;
};

// The track and thumb alone, for rows that own the interaction (the popover switch row).
const SwitchTrack = ({
  size,
  isSelected,
  isFocusVisible,
  isDisabled,
  tone = 'neutral',
}: Props) => (
  <span
    className={[
      styles.track,
      styles[`size${size}`],
      tone === 'selection' ? styles.selection : undefined,
    ]
      .filter(Boolean)
      .join(' ')}
    data-selected={isSelected || undefined}
    data-focus-visible={isFocusVisible || undefined}
    data-disabled={isDisabled || undefined}
    aria-hidden
  >
    <span className={styles.thumb} />
  </span>
);

export default SwitchTrack;
