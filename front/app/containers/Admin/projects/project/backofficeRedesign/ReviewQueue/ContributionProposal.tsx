import React, { useState } from 'react';

import Text from 'design-system/Text';
import TextArea from 'design-system/TextArea';

import {
  Contribution,
  InputReviewDecision,
} from 'api/input_review_items/types';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import ProposalCard from './ProposalCard';
import { addContribution, contributionDraft, ProposalState } from './review';
import styles from './ReviewQueue.module.css';

interface Props {
  index: number;
  contribution: Contribution;
  state: ProposalState;
  // An idea has a title; a survey response answers the open question only.
  isSurvey: boolean;
  isSaving: boolean;
  onDecide: (decision: InputReviewDecision) => void;
  onEmphasise: (index: number | undefined) => void;
}

/** A contribution AI found in a message, for the manager to edit and add. */
const ContributionProposal = ({
  index,
  contribution,
  state,
  isSurvey,
  isSaving,
  onDecide,
  onEmphasise,
}: Props) => {
  const { formatMessage } = useIntl();
  const [draft, setDraft] = useState(() => contributionDraft(contribution));
  const hasTitle = !isSurvey;

  return (
    <ProposalCard
      index={index}
      state={state}
      addLabel={formatMessage(
        isSurvey ? messages.addResponse : messages.addIdea
      )}
      addition={addContribution(index, draft, hasTitle)}
      missingReason={formatMessage(
        hasTitle ? messages.fillInTitleAndText : messages.fillInText
      )}
      isSaving={isSaving}
      onDecide={onDecide}
      onEmphasise={onEmphasise}
    >
      {state === 'open' ? (
        <>
          {hasTitle && (
            <TextArea
              aria-label={formatMessage(messages.titleLabel)}
              rows={2}
              isStrong
              value={draft.title}
              onChange={(title) =>
                setDraft((current) => ({ ...current, title }))
              }
            />
          )}
          <TextArea
            aria-label={formatMessage(
              hasTitle ? messages.descriptionLabel : messages.answerLabel
            )}
            rows={3}
            value={draft.text}
            onChange={(text) => setDraft((current) => ({ ...current, text }))}
          />
        </>
      ) : (
        <div className={styles.decidedText}>
          {hasTitle && (
            <Text variant="uiStrong" tone="tertiary">
              {draft.title}
            </Text>
          )}
          <Text variant="body" tone="tertiary">
            {draft.text}
          </Text>
        </div>
      )}
    </ProposalCard>
  );
};

export default ContributionProposal;
