import { Keys } from 'utils/cl-react-query/types';

import phaseQuestionsKeys from './keys';

export type PhaseQuestionsKeys = Keys<typeof phaseQuestionsKeys>;

export type PhaseQuestionStatus =
  | 'queued'
  | 'in_progress'
  | 'succeeded'
  | 'failed';

export type PhaseQuestionFeedback = 'up' | 'down';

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
    // What AI looked for in the inputs, in a sentence. Set once answered.
    looked_for: string | null;
    // How many of the inputs read are relevant to the question.
    matched_count: number | null;
    // Questions AI suggests asking next.
    follow_ups: string[];
    // Per cited input id, the words of the input the answer quotes.
    quotes: Record<string, string>;
    feedback: PhaseQuestionFeedback | null;
    created_at: string;
    // When the answer was made; null until it is.
    generated_at: string | null;
    // Inputs that came in since the question was asked, which its scope lists
    // and its answer did not read. Null when unknown, as for older questions.
    new_inputs_count: number | null;
    // The cited inputs that were deleted since the answer was made.
    deleted_input_ids: string[];
    // The files sent with the question. The question can be empty with files.
    files: { id: string; name: string; size: number }[];
  };
  relationships: {
    chat: { data: { id: string; type: 'phase_chat' } | null };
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
