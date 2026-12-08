import React from 'react';

import { useIntl } from 'utils/cl-intl';

import Icon from '../Icon';

import messages from './messages';
import styles from './ReviewStatus.module.css';
import '../tokens.css';

type Props = {
  status: 'toReview' | 'toSet' | 'reviewed';
};

// A narrow Setting card hides the word and keeps the icon (Figma: Show label
// off); the title then names the status on hover.
const ReviewStatus = ({ status }: Props) => {
  const { formatMessage } = useIntl();
  const isReviewed = status === 'reviewed';
  const label = formatMessage(messages[status]);

  return (
    <span className={`${styles.reviewStatus} ${styles[status]}`} title={label}>
      <Icon
        name={isReviewed ? 'circle-check-filled-16' : 'circle-dashed-14'}
        className={styles.icon}
      />
      <span data-status-label>{label}</span>
    </span>
  );
};

export default ReviewStatus;
