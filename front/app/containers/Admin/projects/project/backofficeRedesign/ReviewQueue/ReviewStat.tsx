import React from 'react';

import StatRow from 'design-system/StatRow';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import { ReviewQueue } from './useReviewQueue';

/**
 * The side column's count of messages to review, which opens the queue. Like
 * the other counts, it opens nothing while it is 0.
 */
const ReviewStat = ({ queue }: { queue: ReviewQueue }) => {
  const { formatMessage } = useIntl();

  if (!queue.available || !queue.items) return null;

  const label = formatMessage(messages.toReview);
  const pending = queue.items.meta.counts.pending;

  return pending > 0 ? (
    <StatRow
      label={label}
      value={pending}
      onPress={queue.open}
      isPressed={false}
    />
  ) : (
    <StatRow label={label} value={pending} />
  );
};

export default ReviewStat;
