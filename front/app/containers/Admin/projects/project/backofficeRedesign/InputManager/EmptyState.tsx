import React from 'react';

import DesignSystemEmptyState from 'design-system/EmptyState';

import { IPhaseData } from 'api/phases/types';

import { useIntl } from 'utils/cl-intl';
import { pastPresentOrFuture } from 'utils/dateUtils';

import phaseMessages from '../Phase/messages';

import styles from './EmptyState.module.css';
import messages from './messages';
import OfflineFormsButton from './SideColumn/OfflineFormsButton';

interface Props {
  phase: IPhaseData;
}

// Under the list's column heads while the phase has no inputs. A phase that
// has not started says when it will; an open one offers to import the inputs
// collected elsewhere. Voting options come from admins, not residents.
const EmptyState = ({ phase }: Props) => {
  const { formatMessage, formatDate } = useIntl();
  const {
    start_at: startAt,
    end_at: endAt,
    participation_method: participationMethod,
    input_term: inputTerm,
  } = phase.attributes;
  const notStarted = pastPresentOrFuture([startAt, endAt]) === 'future';

  const message = notStarted
    ? formatMessage(messages.phaseStartsOn, {
        inputTerm,
        startDate: formatDate(startAt, {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        }),
      })
    : participationMethod === 'voting'
    ? formatMessage(phaseMessages.manageEmptyVoting)
    : formatMessage(messages.noInputsYet, { inputTerm });

  return (
    <DesignSystemEmptyState context="phase">
      <span className={styles.content}>
        {message}
        {!notStarted && participationMethod !== 'voting' && (
          <span>
            <OfflineFormsButton
              phase={phase}
              label={formatMessage(messages.importInputs, { inputTerm })}
              trigger="emptyState"
            />
          </span>
        )}
      </span>
    </DesignSystemEmptyState>
  );
};

export default EmptyState;
