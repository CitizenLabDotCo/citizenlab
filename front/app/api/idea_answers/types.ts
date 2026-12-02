import { Keys } from 'utils/cl-react-query/types';

import ideaAnswersKeys from './keys';

export type IdeaAnswersKeys = Keys<typeof ideaAnswersKeys>;

/** Answers by question key. null clears an answer. */
export type IdeaAnswers = Record<string, unknown>;

export interface IIdeaAnswersUpdate {
  ideaId: string;
  answers: IdeaAnswers;
  reason?: string;
}

export interface AnswerChange {
  key: string;
  old: unknown;
  new: unknown;
}

export interface IAnswerEditData {
  id: string;
  type: 'answer_edit';
  attributes: {
    created_at: string;
    changes: AnswerChange[];
    reason: string | null;
    user_name: string | null;
  };
}

export interface IAnswerEdits {
  data: IAnswerEditData[];
}
