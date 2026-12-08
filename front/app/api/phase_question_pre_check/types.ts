import { IIdeaQueryParameters } from 'api/ideas/types';

import { Keys } from 'utils/cl-react-query/types';

import phaseQuestionPreCheckKeys from './keys';

export type PhaseQuestionPreCheckKeys = Keys<typeof phaseQuestionPreCheckKeys>;

export interface PreCheckParameters {
  phaseId: string;
  // The same as when asking: in a chat without filters, the chat's inputs.
  chatId?: string;
  filters?: IIdeaQueryParameters<string | string[]>;
  fileIds?: string[];
}

export interface IPhaseQuestionPreCheck {
  data: {
    type: 'phase_question_pre_check';
    attributes: {
      // The inputs a question would read: at most the 500 most recent.
      inputs_count: number;
      listed_count: number;
      // False when the inputs hold more text than AI reads at once.
      fits: boolean;
      // False when the inputs fit, but not with the files.
      files_fit: boolean;
    };
  };
}
