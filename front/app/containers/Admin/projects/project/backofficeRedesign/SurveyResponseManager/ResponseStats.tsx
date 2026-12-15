import React from 'react';

import StatRow from 'design-system/StatRow';

import { useIntl } from 'utils/cl-intl';

import ReviewStat from '../ReviewQueue/ReviewStat';
import { ReviewQueue } from '../ReviewQueue/useReviewQueue';
import StatsSkeleton from '../WorkspaceSkeleton/StatsSkeleton';

import messages from './messages';
import styles from './SurveyResponseManager.module.css';

interface Props {
  total: number | undefined;
  queue: ReviewQueue;
}

/** The side column's counts. */
const ResponseStats = ({
  total,
  queue,
}: Props) => {
  const { formatMessage } = useIntl();

  if (total === undefined) {
    return <StatsSkeleton />;
  }

  return (
    <div className={styles.stats}>
      <StatRow label={formatMessage(messages.responses)} value={total} />
      <ReviewStat queue={queue} />
    </div>
  );
};

export default ResponseStats;
