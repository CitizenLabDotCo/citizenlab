import React from 'react';

import StatRow from 'design-system/StatRow';

import { useIntl } from 'utils/cl-intl';

import ReviewStat from '../ReviewQueue/ReviewStat';
import { ReviewQueue } from '../ReviewQueue/useReviewQueue';
import StatsSkeleton from '../WorkspaceSkeleton/StatsSkeleton';

import DeletedStat from './DeletedStat';
import messages from './messages';
import styles from './SurveyResponseManager.module.css';

interface Props {
  total: number | undefined;
  deletedCount: number | undefined;
  isShowingDeleted: boolean;
  onToggleDeleted: () => void;
  queue: ReviewQueue;
}

/** The side column's counts. The deleted row shows the bin in the list. */
const ResponseStats = ({
  total,
  deletedCount,
  isShowingDeleted,
  onToggleDeleted,
  queue,
}: Props) => {
  const { formatMessage } = useIntl();

  if (total === undefined || deletedCount === undefined) {
    return <StatsSkeleton />;
  }

  return (
    <div className={styles.stats}>
      <StatRow label={formatMessage(messages.responses)} value={total} />
      <DeletedStat
        count={deletedCount}
        isShowing={isShowingDeleted}
        onToggle={onToggleDeleted}
      />
      <ReviewStat queue={queue} />
    </div>
  );
};

export default ResponseStats;
