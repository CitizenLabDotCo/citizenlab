import React from 'react';

import styles from './ReviewQueue.module.css';
import ReviewStat from './ReviewStat';
import { ReviewQueue } from './useReviewQueue';

/** The count of messages to review, for a side column without other stats. */
const ReviewStatCard = ({ queue }: { queue: ReviewQueue }) => {
  if (!queue.available || !queue.items) return null;

  return (
    <div className={styles.statCard}>
      <ReviewStat queue={queue} />
    </div>
  );
};

export default ReviewStatCard;
