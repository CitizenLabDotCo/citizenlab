import { IPhaseCommentsSummary, isSummarizing } from './types';

const summaryWithTask = (state: string): IPhaseCommentsSummary =>
  ({
    data: {
      id: 'summary-1',
      type: 'comments_summary',
      attributes: {},
      relationships: {
        background_task: { data: { id: 'task-1', type: 'background_task' } },
      },
    },
    included: [
      { id: 'task-1', type: 'background_task', attributes: { state } },
    ],
  } as unknown as IPhaseCommentsSummary);

describe('isSummarizing', () => {
  it('is true while the task is queued or runs', () => {
    expect(isSummarizing(summaryWithTask('queued'))).toBe(true);
    expect(isSummarizing(summaryWithTask('in_progress'))).toBe(true);
  });

  it('is false once the task ended, or without a summary', () => {
    expect(isSummarizing(summaryWithTask('succeeded'))).toBe(false);
    expect(isSummarizing(summaryWithTask('failed'))).toBe(false);
    expect(isSummarizing(undefined)).toBe(false);
  });
});
