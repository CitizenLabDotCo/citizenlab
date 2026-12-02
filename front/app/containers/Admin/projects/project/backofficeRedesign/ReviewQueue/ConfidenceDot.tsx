import React from 'react';

import { Confidence } from 'api/input_review_items/types';

import { MessageDescriptor, useIntl } from 'utils/cl-intl';

import messages from './messages';
import styles from './ReviewQueue.module.css';

const LABELS: Record<Confidence, MessageDescriptor> = {
  high: messages.confidenceHigh,
  medium: messages.confidenceMedium,
  low: messages.confidenceLow,
  none: messages.confidenceNone,
};

/** How sure AI was of the answer it matched to a question. */
const ConfidenceDot = ({ confidence }: { confidence: Confidence }) => {
  const { formatMessage } = useIntl();
  const label = formatMessage(LABELS[confidence]);

  return (
    <span
      className={`${styles.confidence} ${styles[confidence]}`}
      role="img"
      aria-label={label}
      title={label}
    />
  );
};

export default ConfidenceDot;
