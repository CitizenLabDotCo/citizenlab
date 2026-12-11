import { act, renderHook } from 'utils/testUtils/rtl';

import usePhaseCounts from './usePhaseCounts';

const mockRefetch = jest.fn();
let mockFailing: string | undefined;

const countsOf = (total: number) => ({
  data: { attributes: { total, idea_status_id: {}, input_topic_id: {} } },
});

jest.mock(
  'api/ideas_filter_counts/useIdeasFilterCounts',
  () => (parameters: Record<string, unknown>) => {
    const name =
      [
        'feedback_needed',
        'official_feedback',
        'content_warnings',
        'published_after',
        'commented_after',
      ].find((key) => key in parameters) ?? 'all';
    return name === mockFailing
      ? { data: undefined, isError: true, refetch: mockRefetch }
      : { data: countsOf(2), isError: false, refetch: mockRefetch };
  }
);

const scope = { projects: ['project-id'], phase: 'phase-id' };

describe('usePhaseCounts', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('gives the counts when every request succeeds', () => {
    mockFailing = undefined;
    const { result } = renderHook(() => usePhaseCounts(scope));

    expect(result.current.failed).toBe(false);
    expect(result.current.counts?.total).toBe(2);
  });

  it('reports a failed count, and retries it', () => {
    mockFailing = 'official_feedback';
    const { result } = renderHook(() => usePhaseCounts(scope));

    expect(result.current.failed).toBe(true);
    expect(result.current.counts).toBeUndefined();

    act(() => result.current.retry());
    expect(mockRefetch).toHaveBeenCalledTimes(1);
  });

  it.each(['content_warnings', 'published_after', 'commented_after'])(
    'does not fail on the optional %s count',
    (name) => {
      mockFailing = name;
      const { result } = renderHook(() => usePhaseCounts(scope));

      expect(result.current.failed).toBe(false);
      expect(result.current.counts?.total).toBe(2);
    }
  );
});
