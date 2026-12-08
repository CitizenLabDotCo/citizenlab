import React from 'react';

import DesignSystemEmptyState from 'design-system/EmptyState';

import { IPhaseData } from 'api/phases/types';

import { useIntl } from 'utils/cl-intl';
import { pastPresentOrFuture } from 'utils/dateUtils';

import phaseMessages from '../Phase/messages';

import messages from './messages';
import useInputTermLabels from './useInputTermLabels';

interface Props {
  phase: IPhaseData;
  isLive: boolean;
}

// The library's empty Manage view: the notebook and one sentence. A phase that
// has not started says when it will. A live project waits for residents rather
// than for going live. Voting options come from admins, not residents.
const EmptyState = ({ phase, isLive }: Props) => {
  const { formatMessage, formatDate } = useIntl();
  const { inputTerm } = useInputTermLabels();
  const {
    start_at: startAt,
    end_at: endAt,
    participation_method: participationMethod,
  } = phase.attributes;

  const message =
    pastPresentOrFuture([startAt, endAt]) === 'future'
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
      : formatMessage(
          isLive ? phaseMessages.manageEmptyLive : phaseMessages.manageEmpty,
          { inputTerm }
        );

  return (
    <DesignSystemEmptyState context="panel" illustration="large">
      {message}
    </DesignSystemEmptyState>
  );
};

export default EmptyState;
