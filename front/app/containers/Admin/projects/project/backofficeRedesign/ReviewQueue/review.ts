import { IFlatCustomField } from 'api/custom_fields/types';
import {
  Confidence,
  Contribution,
  IInputReviewItemData,
  InputReviewAiResult,
  InputReviewDecision,
  ProposalDecision,
  Span,
} from 'api/input_review_items/types';

import {
  AnswerDraft,
  newResponseAnswers,
} from '../SurveyResponseManager/answerEdits';

/** The answers AI matched, as the starting point of the manager's check. */
export const initialDraft = (
  fields: IFlatCustomField[],
  result: InputReviewAiResult
): AnswerDraft => newResponseAnswers(fields, result.answers ?? {});

export const confidenceOf = (
  result: InputReviewAiResult,
  key: string
): Confidence => result.confidence?.[key] ?? 'none';

export const isPending = (item: IInputReviewItemData) =>
  item.attributes.status === 'pending';

export const isReading = (item: IInputReviewItemData) =>
  ['pending', 'in_progress'].includes(item.attributes.ai_status);

/**
 * The passages of the message each proposal comes from. Matched answers are
 * one proposal; otherwise each contribution is one.
 */
export const proposalSpans = (item: IInputReviewItemData): Span[][] => {
  const { matches_answers, ai_result } = item.attributes;
  if (matches_answers) return [ai_result.spans ?? []];
  return (ai_result.contributions ?? []).map(
    (contribution) => contribution.spans ?? []
  );
};

export const decisionOf = (
  item: IInputReviewItemData,
  index: number
): ProposalDecision | undefined => item.attributes.decisions[String(index)];

/** A run of the message, with the proposals that come from it. */
export interface Segment {
  text: string;
  proposals: number[];
}

/**
 * Cuts the message where any proposal's passage starts or ends. Positions
 * count characters as the server does, so a character outside the basic
 * plane (an emoji) counts once. Passages outside the message are left out.
 */
export const segmentsOf = (text: string, spans: Span[][]): Segment[] => {
  const characters = Array.from(text);
  const length = characters.length;
  const valid = spans.map((proposal) =>
    proposal.filter(
      ([start, end]) =>
        Number.isInteger(start) &&
        Number.isInteger(end) &&
        start >= 0 &&
        start < end &&
        end <= length
    )
  );

  const cuts = new Set([0, length]);
  valid.flat().forEach(([start, end]) => {
    cuts.add(start);
    cuts.add(end);
  });
  const positions = [...cuts].sort((a, b) => a - b);

  return positions.slice(0, -1).map((start, position) => {
    const end = positions[position + 1];
    const proposals = valid.flatMap((proposal, index) =>
      proposal.some(([from, to]) => from <= start && end <= to) ? [index] : []
    );
    return { text: characters.slice(start, end).join(''), proposals };
  });
};

/** A contribution as the manager edits it before adding it. */
export interface ContributionDraft {
  title: string;
  text: string;
}

export const contributionDraft = (
  contribution: Contribution
): ContributionDraft => ({
  title: contribution.title,
  text: contribution.text,
});

/**
 * What to send to add a contribution: its edited text, and its title where
 * it becomes an idea. Undefined while something it needs is blank.
 */
export const addContribution = (
  index: number,
  draft: ContributionDraft,
  hasTitle: boolean
): InputReviewDecision | undefined => {
  const text = draft.text.trim();
  const title = draft.title.trim();
  if (!text || (hasTitle && !title)) return undefined;

  return hasTitle
    ? { index, decision: 'add', title, text }
    : { index, decision: 'add', text };
};

/** What to send to add matched answers. Undefined without any answer. */
export const addAnswers = (
  fields: IFlatCustomField[],
  draft: AnswerDraft
): InputReviewDecision | undefined => {
  const answers = newResponseAnswers(fields, draft);
  return Object.keys(answers).length > 0
    ? { index: 0, decision: 'add', answers }
    : undefined;
};

/**
 * The item to show once one is done: the next pending one in the list,
 * otherwise the first pending one before it.
 */
export const nextPendingId = (
  items: IInputReviewItemData[],
  currentId: string
) => {
  const position = items.findIndex((item) => item.id === currentId);
  const after = items.slice(position + 1).find(isPending);
  const before = items.slice(0, Math.max(position, 0)).find(isPending);
  return (after ?? before)?.id;
};

/** A short title for the list: AI's, or the start of the message. */
export const titleOf = (item: IInputReviewItemData) => {
  const { ai_result, raw_text } = item.attributes;
  if (ai_result.title) return ai_result.title;

  const firstLine = raw_text?.trim().split('\n')[0];
  if (!firstLine) return undefined;
  return firstLine.length > 80 ? `${firstLine.slice(0, 79)}…` : firstLine;
};

export type ProposalState = 'open' | ProposalDecision['decision'];

export const proposalState = (
  item: IInputReviewItemData,
  index: number
): ProposalState => decisionOf(item, index)?.decision ?? 'open';
