import { IJobData } from 'api/jobs/types';

// A safety valve for a tracker that never completes (e.g. the worker died): it
// stops blocking new runs after an hour without a sign of life. The tracker is
// touched on every round of a run, so a run that is going never gets this old.
// A job waiting in the queue does not touch it, and only the backend can see the
// queue: its 409 is what really decides whether a new run may start.
const STALE_JOB_AGE_MS = 60 * 60 * 1000;

export const isReportGenerationInProgress = (
  job: IJobData | undefined
): job is IJobData =>
  !!job &&
  job.attributes.completed_at === null &&
  Date.now() - new Date(job.attributes.updated_at).getTime() < STALE_JOB_AGE_MS;

// A run that finished with errors: the tracker completes either way, so the
// errors are what separates a finished report from a failed one.
export const reportGenerationFailed = (job: IJobData | undefined): boolean =>
  !!job &&
  job.attributes.completed_at !== null &&
  job.attributes.errors.length > 0;
