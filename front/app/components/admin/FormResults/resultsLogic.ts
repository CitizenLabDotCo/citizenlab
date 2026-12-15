import { ICustomFieldInputType } from 'api/custom_fields/types';
import {
  QuestionJump,
  ResultGrouped,
  ResultUngrouped,
} from 'api/survey_results/types';

import { usesOnly } from 'utils/formLogic/conditions';
import { matches } from 'utils/formLogic/walkSurvey';

// How the results refer to a jump or a page's next page when filtering.
export const jumpRef = (pageId: string, index: number) => `${pageId}:${index}`;
export const nextPageRef = (pageId: string) => `${pageId}:next`;

// For each question, the jumps of its page that only use that question, in
// order: where its answers lead.
export const jumpsByQuestion = (
  results: (ResultUngrouped | ResultGrouped)[]
): Record<string, QuestionJump[]> => {
  const byQuestion: Record<string, QuestionJump[]> = {};
  let page: ResultUngrouped | ResultGrouped | undefined;
  for (const result of results) {
    if (result.inputType === 'page') {
      page = result;
      continue;
    }
    const pageId = page?.customFieldId;
    const jumps = page?.logic?.jumps ?? [];
    byQuestion[result.customFieldId] = pageId
      ? jumps.flatMap((jump, index) =>
          usesOnly(jump.when, result.customFieldId)
            ? [{ ...jump, ref: jumpRef(pageId, index) }]
            : []
        )
      : [];
  }
  return byQuestion;
};

const MULTIPLE_CHOICE: ICustomFieldInputType[] = [
  'multiselect',
  'multiselect_image',
];

// An answer of the results as a condition sees it: option keys become option
// ids, a multiple choice answer is that option alone, and no answer is
// undefined.
export const conditionAnswer = (
  result: ResultUngrouped,
  answer: string | number | null
): unknown => {
  if (answer === null) return undefined;
  if (typeof answer === 'number') return answer;
  const id = result.multilocs?.answer[answer]?.id ?? answer;
  return MULTIPLE_CHOICE.includes(result.inputType) ? [id] : id;
};

// The jump followed by a respondent who gave only this answer: the first that
// matches.
export const jumpForAnswer = (
  jumps: QuestionJump[],
  questionId: string,
  answer: unknown
) =>
  jumps.find((jump) =>
    matches(jump.when, answer === undefined ? {} : { [questionId]: answer })
  );
