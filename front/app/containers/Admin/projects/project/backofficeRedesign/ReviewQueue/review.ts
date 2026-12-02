import { IFlatCustomField } from 'api/custom_fields/types';
import { IdeaAnswers } from 'api/idea_answers/types';
import {
  Confidence,
  IInputReviewItemData,
  InputReviewApproval,
  InputReviewAiResult,
} from 'api/input_review_items/types';

import {
  AnswerDraft,
  isEditable,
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

/** The answers AI gave but was not sure of, which the manager should check. */
export const unsureCount = (
  fields: IFlatCustomField[],
  result: InputReviewAiResult
) =>
  fields
    .filter(isEditable)
    .filter((field) =>
      ['medium', 'low'].includes(confidenceOf(result, field.key))
    ).length;

/** Every contribution starts out chosen: the manager unticks the ones to drop. */
export const initialSelection = (result: InputReviewAiResult) =>
  (result.contributions ?? []).map((_contribution, index) => index);

export const toggled = (selection: number[], index: number) =>
  selection.includes(index)
    ? selection.filter((chosen) => chosen !== index)
    : [...selection, index].sort((a, b) => a - b);

/**
 * What to send to approve an item: the checked answers, or the chosen
 * contributions. Undefined while there is nothing to approve.
 */
export const approvalFor = (
  item: IInputReviewItemData,
  fields: IFlatCustomField[],
  draft: AnswerDraft,
  selection: number[]
): InputReviewApproval | undefined => {
  if (item.attributes.matches_answers) {
    const answers: IdeaAnswers = newResponseAnswers(fields, draft);
    return Object.keys(answers).length > 0
      ? { id: item.id, answers }
      : undefined;
  }

  return selection.length > 0
    ? { id: item.id, contribution_indexes: selection }
    : undefined;
};

/** Pending items first, as the server lists them, then the rejected ones. */
export const splitByStatus = (items: IInputReviewItemData[]) => ({
  pending: items.filter((item) => item.attributes.status === 'pending'),
  rejected: items.filter((item) => item.attributes.status === 'rejected'),
});
