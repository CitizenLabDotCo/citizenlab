import { RejectReason } from 'api/input_review_items/types';

import { MessageDescriptor } from 'utils/cl-intl';

import messages from './messages';

export const REJECT_REASON_LABELS: Record<RejectReason, MessageDescriptor> = {
  spam: messages.reasonSpam,
  duplicate: messages.reasonDuplicate,
  off_topic: messages.reasonOffTopic,
  unclear: messages.reasonUnclear,
  other: messages.reasonOther,
};
