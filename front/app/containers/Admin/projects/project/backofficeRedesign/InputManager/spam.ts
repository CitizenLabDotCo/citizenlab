import { SpamReason, spamReasons } from 'api/ideas/types';

import { MessageDescriptor } from 'utils/cl-intl';

import messages from './messages';

const SPAM_REASON_LABELS: Record<SpamReason, MessageDescriptor> = {
  duplicate: messages.spamReasonDuplicate,
  burst: messages.spamReasonBurst,
  gibberish: messages.spamReasonGibberish,
  links: messages.spamReasonLinks,
};

/** The labels of the reasons, in a fixed order. Reasons this version does not know are left out. */
export const spamReasonLabels = (reasons: string[] | undefined) =>
  spamReasons
    .filter((reason) => reasons?.includes(reason))
    .map((reason) => SPAM_REASON_LABELS[reason]);
