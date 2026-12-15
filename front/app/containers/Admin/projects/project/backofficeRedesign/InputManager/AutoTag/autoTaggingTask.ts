import {
  IBackgroundTaskData,
  IBackgroundTasks,
} from 'api/analysis_background_tasks/types';

type AutoTaggingAttributes = Extract<
  IBackgroundTaskData['attributes'],
  { type: 'auto_tagging_task' }
>;

export type AutoTaggingTask = IBackgroundTaskData & {
  attributes: AutoTaggingAttributes;
};

const isAutoTagging = (task: IBackgroundTaskData): task is AutoTaggingTask =>
  task.attributes.type === 'auto_tagging_task';

/** The analysis's most recent auto-tagging, whatever its state. */
export const latestAutoTagging = (tasks: IBackgroundTasks | undefined) =>
  tasks?.data
    .filter(isAutoTagging)
    .reduce<AutoTaggingTask | undefined>(
      (latest, task) =>
        !latest || task.attributes.created_at > latest.attributes.created_at
          ? task
          : latest,
      undefined
    );

export const isActive = (task: AutoTaggingTask) =>
  task.attributes.state === 'queued' || task.attributes.state === 'in_progress';
