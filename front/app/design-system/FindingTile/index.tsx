import React from 'react';

import IconButton from '../IconButton';
import UnstyledButton from '../UnstyledButton';

import styles from './FindingTile.module.css';
import '../tokens.css';

type Props = {
  // The finding, a sentence made from a template (not written by AI).
  children: string;
  // What it is counted from, such as "Based on 142 likes".
  basis: string;
  // Opens the finding in its comparison.
  onPress: () => void;
  // Names the assistant's button, such as "Summarize in the chat".
  summarizeLabel: string;
  onSummarize: () => void;
  // While the summary is being asked for.
  isSummarizing?: boolean;
  // Why the assistant can't summarize, and how to make it possible.
  summarizeDisabledReason?: string;
};

// One auto-insight: a group of people that posts or likes a topic clearly
// more or less than average.
const FindingTile = ({
  children,
  basis,
  onPress,
  summarizeLabel,
  onSummarize,
  isSummarizing = false,
  summarizeDisabledReason,
}: Props) => (
  <div className={styles.findingTile}>
    <UnstyledButton className={styles.finding} onPress={onPress}>
      <span className={styles.sentence}>{children}</span>
      <span className={styles.basis}>{basis}</span>
    </UnstyledButton>
    <div className={styles.summarize}>
      <IconButton
        tone="ai"
        icon="sparkles-16"
        aria-label={summarizeLabel}
        onPress={onSummarize}
        isDisabled={isSummarizing}
        disabledReason={summarizeDisabledReason}
      />
    </div>
  </div>
);

export default FindingTile;
