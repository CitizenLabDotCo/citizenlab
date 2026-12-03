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

/** A passage of the message, as [start, end) character positions. */
export type Span = [number, number];

export interface Contribution {
  title: string;
  text: string;
  author_label: string;
  // Where in the message it comes from.
  spans?: Span[];
}

// What AI read from the message: answers matched to the survey's questions,
// or the contributions in it. Empty until it has read it, or when it failed.
export interface InputReviewAiResult {
  // What the message is about, in a few words.
  title?: string;
  answers?: IdeaAnswers;
  confidence?: Record<string, Confidence>;
  // Where in the message the answers come from.
  spans?: Span[];
  contributions?: Contribution[];
}

export type ProposalDecision =
  | { decision: 'added'; input_id: string }
  | { decision: 'discarded' };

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
    reject_reason: string | null;
    reject_note: string | null;
    ai_status: InputReviewAiStatus;
    ai_result: InputReviewAiResult;
    // The manager's decision on each proposal, by its position.
    decisions: Record<string, ProposalDecision>;
    input_ids: string[];
    reviewed_at: string | null;
    created_at: string;
    // Whether AI matches the message to the survey's questions, which makes
    // one proposal, rather than listing contributions, one proposal each.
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

export type InputReviewDecision =
  | { index: number; decision: 'discard' }
  | { index: number; decision: 'add'; answers: IdeaAnswers }
  | { index: number; decision: 'add'; title?: string; text: string };

export interface InputReviewDecisions {
  id: string;
  decisions: InputReviewDecision[];
}
