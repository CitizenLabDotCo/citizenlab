import { act, renderHook } from 'utils/testUtils/rtl';

import usePendingTagDelete, { UNDO_FOR } from './usePendingTagDelete';

const tag = { id: 'culture', name: 'Culture' };

describe('usePendingTagDelete', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('deletes the tag once the undo window is over', () => {
    const deleteTag = jest.fn();
    const { result } = renderHook(() => usePendingTagDelete(deleteTag));

    act(() => result.current.remove(tag));
    expect(result.current.pending).toEqual(tag);
    expect(deleteTag).not.toHaveBeenCalled();

    act(() => jest.advanceTimersByTime(UNDO_FOR));
    expect(deleteTag).toHaveBeenCalledWith('culture');
    expect(result.current.pending).toBeNull();
  });

  it('keeps the tag on undo', () => {
    const deleteTag = jest.fn();
    const { result } = renderHook(() => usePendingTagDelete(deleteTag));

    act(() => result.current.remove(tag));
    act(() => result.current.undo());
    act(() => jest.advanceTimersByTime(UNDO_FOR));

    expect(deleteTag).not.toHaveBeenCalled();
    expect(result.current.pending).toBeNull();
  });

  it('deletes the waiting tag when another is deleted or the screen closes', () => {
    const deleteTag = jest.fn();
    const { result, unmount } = renderHook(() =>
      usePendingTagDelete(deleteTag)
    );

    act(() => result.current.remove(tag));
    act(() => result.current.remove({ id: 'parks', name: 'Parks' }));
    expect(deleteTag).toHaveBeenCalledWith('culture');

    unmount();
    expect(deleteTag).toHaveBeenCalledWith('parks');
  });
});
