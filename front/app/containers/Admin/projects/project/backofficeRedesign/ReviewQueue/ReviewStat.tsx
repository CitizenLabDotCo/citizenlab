import React from 'react';

import StatRow from 'design-system/StatRow';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import { ReviewQueue } from './useReviewQueue';

/**
 * The side column's count of messages to review. It opens the queue even at 0,
 * because the queue is where a manager adds a message.
 */
const ReviewStat = ({ queue }: { queue: ReviewQueue }) => {
  const { formatMessage } = useIntl();

  if (!queue.available || !queue.items) return null;

  return (
    <StatRow
      label={formatMessage(messages.toReview)}
      value={queue.items.meta.counts.pending}
      onPress={queue.open}
      isPressed={false}
    />
  );
};

export default ReviewStat;
