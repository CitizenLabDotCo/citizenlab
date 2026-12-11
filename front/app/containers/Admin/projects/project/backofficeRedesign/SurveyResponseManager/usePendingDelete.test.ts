import { deleteIdeas } from 'api/ideas/useDeleteIdea';

import createQueryClientWrapper from 'utils/testUtils/queryClientWrapper';
import { act, renderHook } from 'utils/testUtils/rtl';

import usePendingDelete, { UNDO_WINDOW_MS } from './usePendingDelete';

jest.mock('api/ideas/useDeleteIdea', () => ({
  deleteIdeas: jest.fn(),
  invalidateAfterIdeaDelete: jest.fn(),
}));

const mockDeleteIdeas = jest.mocked(deleteIdeas);

const setup = () => {
  const onDeleted = jest.fn();
  const onFailed = jest.fn();
  const hook = renderHook(() => usePendingDelete({ onDeleted, onFailed }), {
    wrapper: createQueryClientWrapper(),
  });
  return { ...hook, onDeleted, onFailed };
};

describe('usePendingDelete', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockDeleteIdeas.mockReset();
    mockDeleteIdeas.mockResolvedValue(null);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('hides the inputs at once and sends the delete after the undo window', async () => {
    const { result, onDeleted } = setup();

    act(() => result.current.schedule(['a', 'b']));

    expect(result.current.pendingIds).toEqual(['a', 'b']);
    expect(result.current.hiddenIds).toEqual(new Set(['a', 'b']));
    expect(mockDeleteIdeas).not.toHaveBeenCalled();

    await act(async () => {
      jest.advanceTimersByTime(UNDO_WINDOW_MS);
    });

    expect(mockDeleteIdeas).toHaveBeenCalledWith(['a', 'b']);
    expect(onDeleted).toHaveBeenCalledWith(['a', 'b']);
    expect(result.current.pendingIds).toEqual([]);
    expect(result.current.hiddenIds).toEqual(new Set(['a', 'b']));
  });

  it('sends nothing and shows the inputs again on undo', async () => {
    const { result } = setup();

    act(() => result.current.schedule(['a']));
    act(() => result.current.undo());
    await act(async () => {
      jest.advanceTimersByTime(UNDO_WINDOW_MS);
    });

    expect(mockDeleteIdeas).not.toHaveBeenCalled();
    expect(result.current.pendingIds).toEqual([]);
    expect(result.current.hiddenIds.size).toBe(0);
  });

  it('sends the first delete at once when a second one starts', async () => {
    const { result } = setup();

    act(() => result.current.schedule(['a']));
    await act(async () => result.current.schedule(['b']));

    expect(mockDeleteIdeas).toHaveBeenCalledTimes(1);
    expect(mockDeleteIdeas).toHaveBeenCalledWith(['a']);
    expect(result.current.pendingIds).toEqual(['b']);
  });

  it('sends at once when dismissed', async () => {
    const { result } = setup();

    act(() => result.current.schedule(['a']));
    await act(async () => result.current.commit());

    expect(mockDeleteIdeas).toHaveBeenCalledWith(['a']);
  });

  it('shows the inputs again and reports a failed delete', async () => {
    mockDeleteIdeas.mockRejectedValue(new Error('failed'));
    const { result, onDeleted, onFailed } = setup();

    act(() => result.current.schedule(['a']));
    await act(async () => {
      jest.advanceTimersByTime(UNDO_WINDOW_MS);
    });

    expect(onFailed).toHaveBeenCalledWith(['a']);
    expect(onDeleted).not.toHaveBeenCalled();
    expect(result.current.hiddenIds.size).toBe(0);
  });

  it('sends the delete when the page is closed', () => {
    const { result } = setup();

    act(() => result.current.schedule(['a']));
    act(() => {
      window.dispatchEvent(new Event('pagehide'));
    });

    expect(mockDeleteIdeas).toHaveBeenCalledWith(['a'], { keepalive: true });
  });

  it('sends the delete when the manager closes', () => {
    const { result, unmount } = setup();

    act(() => result.current.schedule(['a']));
    unmount();

    expect(mockDeleteIdeas).toHaveBeenCalledWith(['a']);
  });
});
