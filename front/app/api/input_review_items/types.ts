import { IdeaAnswers } from 'api/idea_answers/types';
import { ManualChannel } from 'api/manual_responses/types';

import { Keys } from 'utils/cl-react-query/types';

import inputReviewItemsKeys from './keys';

export type InputReviewItemsKeys = Keys<typeof inputReviewItemsKeys>;

export type InputReviewKind = 'structured' | 'group_chat';
export type InputReviewStatus = 'pending' | 'approved' | 'rejected';
export type InputReviewAiStatus =
  | 'pending'
  | 'in_progress'
  | 'succeeded'
  | 'failed';
export type Confidence = 'high' | 'medium' | 'low' | 'none';

// Must match InputReviewItem::REJECT_REASONS on the server.
export const rejectReasons = [
  'spam',
  'duplicate',
  'off_topic',
  'unclear',
  'other',
] as const;
export type RejectReason = (typeof rejectReasons)[number];

export interface Contribution {
  title: string;
  text: string;
  author_label: string;
}

// What AI read from the message: answers matched to the survey's questions,
// or the contributions in it. Empty until it has read it, or when it failed.
export interface InputReviewAiResult {
  answers?: IdeaAnswers;
  confidence?: Record<string, Confidence>;
  contributions?: Contribution[];
}

export interface IInputReviewItemData {
  id: string;
  type: 'input_review_item';
  attributes: {
    channel: ManualChannel;
    kind: InputReviewKind;
    // Wiped once the item is approved or rejected.
    raw_text: string | null;
    from_label: string | null;
    received_at: string;
    status: InputReviewStatus;
    reject_reason: RejectReason | null;
    reject_note: string | null;
    ai_status: InputReviewAiStatus;
    ai_result: InputReviewAiResult;
    input_ids: string[];
    reviewed_at: string | null;
    created_at: string;
    // Whether AI matches the message to the survey's questions, rather than
    // listing contributions.
    matches_answers: boolean;
  };
}

export interface IInputReviewItem {
  data: IInputReviewItemData;
}

export interface IInputReviewItems {
  data: IInputReviewItemData[];
  meta: { counts: Record<InputReviewStatus, number> };
}

export interface IInputReviewItemAdd {
  phaseId: string;
  channel: ManualChannel;
  kind: InputReviewKind;
  raw_text: string;
  from_label?: string;
}

export type InputReviewApproval =
  | { id: string; answers: IdeaAnswers }
  | { id: string; contribution_indexes: number[] };

export interface InputReviewRejection {
  id: string;
  reject_reason: RejectReason;
  reject_note?: string;
}
