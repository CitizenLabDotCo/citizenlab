import React, { ReactNode, useState } from 'react';

import Tabs, { Tab, TabList, TabPanel } from 'design-system/Tabs';

import useInputReviewItems from 'api/input_review_items/useInputReviewItems';
import { IPhaseData } from 'api/phases/types';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import ReviewQueue from './ReviewQueue';
import styles from './ReviewQueue.module.css';
import useReviewQueueAvailable from './useReviewQueueAvailable';
import 'design-system/tokens.css';

type TabKey = 'list' | 'review';

interface Props {
  phase: IPhaseData;
  listLabel: string;
  listCount?: number;
  // The list of inputs.
  children: ReactNode;
}

/**
 * Puts the phase's list next to the queue of messages from other channels
 * that wait for review. Shows the list alone where there is no queue.
 */
const ReviewTabs = ({ phase, listLabel, listCount, children }: Props) => {
  const { formatMessage } = useIntl();
  const available = useReviewQueueAvailable(phase);
  const [selected, setSelected] = useState<TabKey>('list');
  const { data: items } = useInputReviewItems({
    phaseId: phase.id,
    enabled: available,
  });

  if (!available) return <>{children}</>;

  const pendingCount = items?.meta.counts.pending;

  return (
    <div className={styles.tabs}>
      <Tabs
        selectedKey={selected}
        onSelectionChange={(key) =>
          setSelected(key === 'review' ? 'review' : 'list')
        }
      >
        <TabList aria-label={formatMessage(messages.needsReview)}>
          <Tab id="list">
            {listLabel}{' '}
            {listCount !== undefined && (
              <span className={styles.tabCount}>{listCount}</span>
            )}
          </Tab>
          <Tab id="review">
            {formatMessage(messages.needsReview)}{' '}
            {pendingCount !== undefined && (
              <span className={styles.tabCount}>{pendingCount}</span>
            )}
          </Tab>
        </TabList>
        <TabPanel id="list">{children}</TabPanel>
        <TabPanel id="review">
          <ReviewQueue phase={phase} items={items} />
        </TabPanel>
      </Tabs>
    </div>
  );
};

export default ReviewTabs;
