import { Keys } from 'utils/cl-react-query/types';

import phaseQuestionsKeys from './keys';

export type PhaseQuestionsKeys = Keys<typeof phaseQuestionsKeys>;

export type PhaseQuestionStatus =
  | 'queued'
  | 'in_progress'
  | 'succeeded'
  | 'failed';

export interface IPhaseQuestionData {
  id: string;
  type: 'phase_question';
  attributes: {
    question: string;
    // Cites inputs as `[<input id>]`. Empty until the question is answered.
    answer: string | null;
    status: PhaseQuestionStatus;
    // The inputs the answer is based on.
    inputs_count: number;
    // True when more inputs were listed than AI reads: it read the most recent ones.
    capped: boolean;
    created_at: string;
  };
}

export interface IPhaseQuestion {
  data: IPhaseQuestionData;
}

export interface IPhaseQuestions {
  data: IPhaseQuestionData[];
}

export const isPending = (status: PhaseQuestionStatus) =>
  status === 'queued' || status === 'in_progress';
