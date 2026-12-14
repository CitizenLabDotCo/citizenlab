import { IBackgroundTaskData } from 'api/analysis_background_tasks/types';

import { isActive, latestAutoTagging } from './autoTaggingTask';

type State = 'queued' | 'in_progress' | 'succeeded' | 'failed';

const times = (createdAt: string) => ({
  progress: null,
  created_at: createdAt,
  updated_at: createdAt,
  started_at: null,
  ended_at: null,
  failure_reason: null,
});

const autoTagging = (
  id: string,
  createdAt: string,
  state: State = 'succeeded'
): IBackgroundTaskData => ({
  id,
  type: 'background_task',
  attributes: {
    ...times(createdAt),
    type: 'auto_tagging_task',
    auto_tagging_method: 'nlp_topic',
    state,
  },
});

const summary = (id: string, createdAt: string): IBackgroundTaskData => ({
  id,
  type: 'background_task',
  attributes: {
    ...times(createdAt),
    type: 'summarization_task',
    state: 'succeeded',
  },
});

describe('latestAutoTagging', () => {
  it('picks the newest auto-tagging, leaving out summaries', () => {
    const latest = latestAutoTagging({
      data: [
        autoTagging('old', '2026-12-01T10:00:00Z'),
        summary('summary', '2026-12-10T10:00:00Z'),
        autoTagging('new', '2026-12-09T10:00:00Z'),
      ],
    });

    expect(latest?.id).toBe('new');
  });

  it('is undefined without auto-taggings', () => {
    expect(latestAutoTagging(undefined)).toBeUndefined();
    expect(
      latestAutoTagging({ data: [summary('summary', '2026-12-10T10:00:00Z')] })
    ).toBeUndefined();
  });
});

describe('isActive', () => {
  it.each<[State, boolean]>([
    ['queued', true],
    ['in_progress', true],
    ['succeeded', false],
    ['failed', false],
  ])('is %s: %s', (state, active) => {
    const task = latestAutoTagging({
      data: [autoTagging('task', '2026-12-09T10:00:00Z', state)],
    });

    expect(task && isActive(task)).toBe(active);
  });
});
