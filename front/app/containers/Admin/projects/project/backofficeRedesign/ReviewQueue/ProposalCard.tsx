import React, { ReactNode } from 'react';

import Button from 'design-system/Button';
import Icon from 'design-system/Icon';

import { InputReviewDecision } from 'api/input_review_items/types';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import { ProposalState } from './review';
import styles from './ReviewQueue.module.css';

interface Props {
  index: number;
  state: ProposalState;
  addLabel: string;
  // What adding it sends; undefined while something it needs is blank.
  addition: InputReviewDecision | undefined;
  // Why it cannot be added yet.
  missingReason: string;
  isSaving: boolean;
  onDecide: (decision: InputReviewDecision) => void;
  // Points at the proposal, or at none, so its passages stand out.
  onEmphasise: (index: number | undefined) => void;
  children: ReactNode;
}

/** One input AI proposes from a message, to add or discard. */
const ProposalCard = ({
  index,
  state,
  addLabel,
  addition,
  missingReason,
  isSaving,
  onDecide,
  onEmphasise,
  children,
}: Props) => {
  const { formatMessage } = useIntl();

  return (
    <div
      role="group"
      className={styles.proposal}
      data-decided={state !== 'open' || undefined}
      onMouseEnter={() => onEmphasise(index)}
      onMouseLeave={() => onEmphasise(undefined)}
      onFocus={() => onEmphasise(index)}
      onBlur={() => onEmphasise(undefined)}
    >
      {children}
      {state === 'open' ? (
        <div className={styles.proposalActions}>
          <Button
            variant="quietSubtle"
            size={28}
            isDisabled={isSaving}
            onPress={() => onDecide({ index, decision: 'discard' })}
          >
            {formatMessage(messages.discard)}
          </Button>
          <Button
            variant="primary"
            size={28}
            isPending={isSaving}
            disabledReason={addition ? undefined : missingReason}
            onPress={() => {
              if (addition) onDecide(addition);
            }}
          >
            {addLabel}
          </Button>
        </div>
      ) : (
        <span className={styles.proposalStatus}>
          {state === 'added' && <Icon name="check-14" />}
          {formatMessage(
            state === 'added' ? messages.addedToList : messages.discarded
          )}
        </span>
      )}
    </div>
  );
};

export default ProposalCard;
