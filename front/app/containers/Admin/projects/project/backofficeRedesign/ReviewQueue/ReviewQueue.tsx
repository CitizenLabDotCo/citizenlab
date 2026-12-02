import React, { useState } from 'react';

import Button from 'design-system/Button';
import Disclosure from 'design-system/Disclosure';
import EmptyState from 'design-system/EmptyState';
import Text from 'design-system/Text';

import useCustomFields from 'api/custom_fields/useCustomFields';
import { IInputReviewItems } from 'api/input_review_items/types';
import { IPhaseData } from 'api/phases/types';

import { useIntl } from 'utils/cl-intl';

import { panelQuestions } from '../SurveyResponseManager/answers';
import ListRowsSkeleton from '../WorkspaceSkeleton/ListRowsSkeleton';

import AddItemModal from './AddItemModal';
import messages from './messages';
import RejectedList from './RejectedList';
import { splitByStatus } from './review';
import ReviewCard from './ReviewCard';
import styles from './ReviewQueue.module.css';

interface Props {
  phase: IPhaseData;
  items: IInputReviewItems | undefined;
}

/** Messages from other channels, waiting for a manager to approve or reject them. */
const ReviewQueue = ({ phase, items }: Props) => {
  const { formatMessage } = useIntl();
  const [adding, setAdding] = useState(false);
  const isSurvey = phase.attributes.participation_method === 'native_survey';
  const { data: fields } = useCustomFields({
    projectId: phase.relationships.project.data.id,
    phaseId: phase.id,
  });

  // The cards start from AI's answers to the questions, so they wait for both.
  if (!items || !fields) return <ListRowsSkeleton />;

  const { pending, rejected } = splitByStatus(items.data);

  return (
    <div className={styles.queue}>
      <div className={styles.queueHeader}>
        <Text variant="body" tone="secondary">
          {formatMessage(isSurvey ? messages.introSurvey : messages.intro)}
        </Text>
        <Button icon="plus-16" onPress={() => setAdding(true)}>
          {formatMessage(messages.addFromChannel)}
        </Button>
      </div>
      {pending.length === 0 ? (
        <EmptyState context="list">
          {formatMessage(messages.allCaughtUpDescription)}
        </EmptyState>
      ) : (
        pending.map((item) => (
          <ReviewCard
            // AI's result is where the manager's check starts from.
            key={`${item.id}:${item.attributes.ai_status}`}
            item={item}
            questions={panelQuestions(fields)}
            isSurvey={isSurvey}
          />
        ))
      )}
      {rejected.length > 0 && (
        <Disclosure
          title={formatMessage(messages.rejected, { count: rejected.length })}
        >
          <Text variant="small" tone="tertiary">
            {formatMessage(messages.rejectedTextWiped)}
          </Text>
          <RejectedList items={rejected} />
        </Disclosure>
      )}
      {adding && (
        <AddItemModal phaseId={phase.id} onClose={() => setAdding(false)} />
      )}
    </div>
  );
};

export default ReviewQueue;
