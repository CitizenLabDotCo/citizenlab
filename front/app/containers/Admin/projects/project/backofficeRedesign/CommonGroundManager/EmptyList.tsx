import React from 'react';

import DesignSystemEmptyState from 'design-system/EmptyState';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';

// The library's empty Manage view: the notebook and one sentence. A live
// project waits for residents rather than for going live.
const EmptyList = ({ isLive }: { isLive: boolean }) => {
  const { formatMessage } = useIntl();

  return (
    <DesignSystemEmptyState context="panel" illustration="large">
      {formatMessage(isLive ? messages.manageEmptyLive : messages.manageEmpty)}
    </DesignSystemEmptyState>
  );
};

export default EmptyList;
