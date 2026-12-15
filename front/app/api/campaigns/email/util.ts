import { HttpError } from 'utils/cl-react-query/fetcher';

import { CampaignContext } from '../types';

import { IEmailCampaignData, SendEmailCampaignError } from './types';

export function isEmailCampaignDraft(campaign: IEmailCampaignData) {
  return (
    campaign.attributes.deliveries_count === 0 &&
    !campaign.attributes.scheduled_at
  );
}

// The request reached the server, but its answer never came back: the load
// balancer gave up (504), the worker died (502) or the connection dropped
// (fetch throws a TypeError). The send may still go through.
export function isSendOutcomeUnknown(error: SendEmailCampaignError | null) {
  if (error instanceof TypeError) return true;
  return (
    error instanceof HttpError && (error.status === 502 || error.status === 504)
  );
}

// Long enough for the biggest sends we've seen (~15k recipients at ~50 per
// second, so about 5 minutes), counted from when the admin clicked Send.
const SEND_POLL_DURATION = 10 * 60 * 1000;

export function getSendPollDeadline(
  error: SendEmailCampaignError | null,
  submittedAt: number
) {
  return isSendOutcomeUnknown(error)
    ? submittedAt + SEND_POLL_DURATION
    : undefined;
}

// When the campaign was last checked, whether the check worked or failed. A
// failed check still counts, so polling stops at the deadline even if every
// check after a timeout fails.
export function getLastCheckedAt({
  dataUpdatedAt,
  errorUpdatedAt,
}: {
  dataUpdatedAt: number;
  errorUpdatedAt: number;
}) {
  return Math.max(dataUpdatedAt, errorUpdatedAt);
}

export function getEmailCampaignsContextPath({
  projectId,
  phaseId,
}: CampaignContext = {}) {
  if (phaseId) {
    return `phases/${phaseId}/campaigns`;
  } else if (projectId) {
    return `projects/${projectId}/campaigns`;
  }
  return 'campaigns';
}
