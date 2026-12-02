import React, { useState } from 'react';

import Button from 'design-system/Button';
import EmptyState from 'design-system/EmptyState';
import IconButton from 'design-system/IconButton';

import useCustomFields from 'api/custom_fields/useCustomFields';
import { IInputReviewItems } from 'api/input_review_items/types';
import { IPhaseData } from 'api/phases/types';

import { useIntl } from 'utils/cl-intl';

import ListRowsSkeleton from '../WorkspaceSkeleton/ListRowsSkeleton';

import AddItemModal from './AddItemModal';
import messages from './messages';
import { isPending } from './review';
import ReviewPanes from './ReviewPanes';
import styles from './ReviewQueue.module.css';

interface Props {
  phase: IPhaseData;
  items: IInputReviewItems | undefined;
  onClose: () => void;
}

/**
 * Messages from other channels, in place of the list: the queue, the message
 * with the passages AI used highlighted, and what AI proposes from it.
 */
const ReviewView = ({ phase, items, onClose }: Props) => {
  const { formatMessage } = useIntl();
  const [adding, setAdding] = useState(false);
  const [chosenId, setChosenId] = useState<string>();
  const isSurvey = phase.attributes.participation_method === 'native_survey';
  const { data: fields } = useCustomFields({
    projectId: phase.relationships.project.data.id,
    phaseId: phase.id,
  });

  const list = items?.data ?? [];
  const selected =
    list.find((item) => item.id === chosenId) ??
    list.find(isPending) ??
    list.at(0);

  return (
    <div className={styles.view}>
      <div className={styles.header}>
        <IconButton
          icon="chevron-left-16"
          aria-label={formatMessage(messages.backToList)}
          onPress={onClose}
        />
        <h2 className={styles.title}>{formatMessage(messages.toReview)}</h2>
        {items && (
          <span className={styles.left}>
            {formatMessage(messages.left, {
              count: items.meta.counts.pending,
            })}
          </span>
        )}
        <span className={styles.headerEnd}>
          <Button
            variant="quiet"
            size={28}
            icon="plus-16"
            onPress={() => setAdding(true)}
          >
            {formatMessage(messages.addFromChannel)}
          </Button>
        </span>
      </div>
      {!items || !fields ? (
        // The proposals start from AI's answers to the questions, so they
        // wait for both.
        <ListRowsSkeleton />
      ) : selected ? (
        <ReviewPanes
          items={list}
          selected={selected}
          onSelect={setChosenId}
          fields={fields}
          isSurvey={isSurvey}
        />
      ) : (
        <EmptyState context="panel" illustration="large">
          {formatMessage(messages.allCaughtUpDescription2)}
        </EmptyState>
      )}
      {adding && (
        <AddItemModal phaseId={phase.id} onClose={() => setAdding(false)} />
      )}
    </div>
  );
};

export default ReviewView;
