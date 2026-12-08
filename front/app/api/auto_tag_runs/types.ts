import { Keys } from 'utils/cl-react-query/types';

import autoTagRunsKeys from './keys';

export type AutoTagRunsKeys = Keys<typeof autoTagRunsKeys>;

// The AI analysis methods the input manager offers. Platform tags are left
// out: they are the inputs' project tags already.
export const autoTaggingMethods = [
  'nlp_topic',
  'label_classification',
  'few_shot_classification',
  'sentiment',
  'controversial',
  'language',
] as const;

export type AutoTaggingMethod = (typeof autoTaggingMethods)[number];

export type AutoTagRunStatus =
  | 'queued'
  | 'in_progress'
  | 'succeeded'
  | 'failed';

export interface IAutoTagRunData {
  id: string;
  type: 'auto_tag_run';
  attributes: {
    status: AutoTagRunStatus;
    auto_tagging_method: AutoTaggingMethod;
    inputs_count: number;
    // The project tags the run applied, once it has ended.
    tags_count: number | null;
    // The inputs the run got through, once it has ended: fewer than
    // `inputs_count` when it failed partway.
    done_count: number | null;
    // From 0 to 1, while the method runs.
    progress: number | null;
    created_at: string;
  };
}

export interface IAutoTagRun {
  data: IAutoTagRunData;
}

export const isRunning = (run: IAutoTagRunData | null | undefined) =>
  run?.attributes.status === 'queued' ||
  run?.attributes.status === 'in_progress';
