import { IBackgroundTaskData } from 'api/analysis_background_tasks/types';
import { ICommentsSummaryData } from 'api/analysis_comments_summaries/types';

import { Keys } from 'utils/cl-react-query/types';

import phaseCommentsSummariesKeys from './keys';

export type PhaseCommentsSummariesKeys = Keys<
  typeof phaseCommentsSummariesKeys
>;

export interface IPhaseCommentsSummaryParams {
  phaseId: string;
  inputId: string;
}

// The comments summary of an input, with the task that writes it.
export interface IPhaseCommentsSummary {
  data: ICommentsSummaryData;
  included: IBackgroundTaskData[];
}

// Still being written: the task has not ended.
export const isSummarizing = (summary: IPhaseCommentsSummary | undefined) =>
  !!summary &&
  summary.included.some(
    (task) =>
      task.id === summary.data.relationships.background_task.data.id &&
      (task.attributes.state === 'queued' ||
        task.attributes.state === 'in_progress')
  );
