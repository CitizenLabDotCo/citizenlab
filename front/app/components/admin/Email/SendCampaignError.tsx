import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import {
  IEmailCampaignData,
  SendEmailCampaignError,
} from 'api/campaigns/email/types';
import { isSendOutcomeUnknown } from 'api/campaigns/email/util';

import Error from 'components/UI/Error';
import Warning from 'components/UI/Warning';

import { useIntl } from 'utils/cl-intl';
import { isCLErrorsWrapper } from 'utils/errorUtils';

import messages from './messages';

interface Props {
  error: SendEmailCampaignError | null;
  campaign: IEmailCampaignData;
  pollDeadline?: number;
  checkedAt: number;
}

const SendCampaignError = ({
  error,
  campaign,
  pollDeadline,
  checkedAt,
}: Props) => {
  const { formatMessage } = useIntl();

  if (!error) return null;

  if (isCLErrorsWrapper(error)) {
    return (
      <Box mb="8px">
        <Error apiErrors={error.errors.base} />
      </Box>
    );
  }

  if (!isSendOutcomeUnknown(error)) {
    return (
      <Box mb="8px">
        <Error text={formatMessage(messages.sendFailed)} />
      </Box>
    );
  }

  if (campaign.attributes.deliveries_count > 0) return null;

  const stoppedChecking =
    pollDeadline !== undefined && checkedAt >= pollDeadline;

  return (
    <Box mb="8px">
      {/* The warning appears after a delay, so announce it to screen readers. */}
      <Warning role="status">
        {formatMessage(
          stoppedChecking ? messages.sendUnconfirmed : messages.sendStillRunning
        )}
      </Warning>
    </Box>
  );
};

export default SendCampaignError;
