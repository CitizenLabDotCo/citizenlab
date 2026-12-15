import React from 'react';

import { emailCampaignsData } from 'api/campaigns/email/__mocks__/useEmailCampaigns';
import {
  IEmailCampaignData,
  SendEmailCampaignError,
} from 'api/campaigns/email/types';

import { HttpError } from 'utils/cl-react-query/fetcher';
import { render, screen } from 'utils/testUtils/rtl';

import SendCampaignError from './SendCampaignError';

const stillRunningText = /Sending is taking longer than expected/;
const unconfirmedText = /We couldn't confirm that the email was sent/;
const failedText = /The email could not be sent/;

const gatewayTimeout = new HttpError('Gateway timeout', 504);

const makeCampaign = (deliveriesCount: number): IEmailCampaignData => ({
  ...emailCampaignsData[0],
  attributes: {
    ...emailCampaignsData[0].attributes,
    deliveries_count: deliveriesCount,
  },
});

const renderError = ({
  error,
  deliveriesCount = 0,
  pollDeadline = 1000,
  checkedAt = 500,
}: {
  error: SendEmailCampaignError | null;
  deliveriesCount?: number;
  pollDeadline?: number;
  checkedAt?: number;
}) =>
  render(
    <SendCampaignError
      error={error}
      campaign={makeCampaign(deliveriesCount)}
      pollDeadline={pollDeadline}
      checkedAt={checkedAt}
    />
  );

describe('SendCampaignError', () => {
  it('renders nothing without an error', () => {
    renderError({ error: null });
    expect(screen.queryByText(stillRunningText)).not.toBeInTheDocument();
    expect(screen.queryByText(failedText)).not.toBeInTheDocument();
  });

  it('warns that the email may still be sending after a gateway timeout', () => {
    renderError({ error: gatewayTimeout });
    expect(screen.getByRole('status')).toHaveTextContent(stillRunningText);
  });

  it('warns that the email may still be sending after a dropped connection', () => {
    renderError({ error: new TypeError('Failed to fetch') });
    expect(screen.getByText(stillRunningText)).toBeInTheDocument();
  });

  it('drops the warning once the campaign has deliveries', () => {
    renderError({ error: gatewayTimeout, deliveriesCount: 11362 });
    expect(screen.queryByText(stillRunningText)).not.toBeInTheDocument();
    expect(screen.queryByText(unconfirmedText)).not.toBeInTheDocument();
  });

  it('says the send is unconfirmed once it stopped checking', () => {
    renderError({ error: gatewayTimeout, checkedAt: 1000 });
    expect(screen.getByText(unconfirmedText)).toBeInTheDocument();
    expect(screen.queryByText(stillRunningText)).not.toBeInTheDocument();
  });

  it('says the send failed when the server certainly did not send it', () => {
    renderError({
      error: new HttpError('Unsupported case. No valid JSON.', 401),
    });
    expect(screen.getByText(failedText)).toBeInTheDocument();
    expect(screen.queryByText(stillRunningText)).not.toBeInTheDocument();
  });

  it('shows the API error instead of the warning', () => {
    renderError({ error: { errors: { base: [{ error: 'already_sent' }] } } });
    expect(screen.queryByText(stillRunningText)).not.toBeInTheDocument();
    expect(screen.queryByText(failedText)).not.toBeInTheDocument();
  });
});
