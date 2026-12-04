import React from 'react';

import DesignSystemEmptyState from 'design-system/EmptyState';

import { useIntl } from 'utils/cl-intl';

import phaseMessages from '../Phase/messages';

import useInputTermLabels from './useInputTermLabels';

interface Props {
  isLive: boolean;
  isVoting?: boolean;
}

// The library's empty Manage view: the notebook and one sentence. A live
// project waits for residents rather than for going live. Voting options come
// from admins, not residents.
const EmptyState = ({ isLive, isVoting = false }: Props) => {
  const { formatMessage } = useIntl();
  const { inputTerm } = useInputTermLabels();

  return (
    <DesignSystemEmptyState context="panel" illustration="large">
      {isVoting
        ? formatMessage(phaseMessages.manageEmptyVoting)
        : formatMessage(
            isLive ? phaseMessages.manageEmptyLive : phaseMessages.manageEmpty,
            { inputTerm }
          )}
    </DesignSystemEmptyState>
  );
};

export default EmptyState;
