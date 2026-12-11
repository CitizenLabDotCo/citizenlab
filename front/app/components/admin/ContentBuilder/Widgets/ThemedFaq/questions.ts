import { optionalMultiloc, toListItems } from '../_themed/props';

import { Question } from './types';

// The design's list sizes.
export const MIN_QUESTIONS = 2;
export const MAX_QUESTIONS = 8;

export const toQuestions = (value: unknown): Question[] =>
  toListItems(value, MAX_QUESTIONS, (item, id) => ({
    id,
    questionMultiloc: optionalMultiloc(item.questionMultiloc),
    answerMultiloc: optionalMultiloc(item.answerMultiloc),
  }));
