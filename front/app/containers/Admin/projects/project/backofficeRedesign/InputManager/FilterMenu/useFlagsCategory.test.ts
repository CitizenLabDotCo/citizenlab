import { renderHook } from 'utils/testUtils/rtl';

import useFlagsCategory from './useFlagsCategory';

describe('useFlagsCategory', () => {
  it('offers the flags the user may see, with their counts', () => {
    const { result } = renderHook(() =>
      useFlagsCategory({
        filters: {},
        setFilters: jest.fn(),
        contentWarningsCount: 4,
        likelySpamCount: 2,
      })
    );

    expect(result.current?.options).toEqual([
      { value: 'contentWarnings', label: 'Content warnings', count: 4 },
      { value: 'likelySpam', label: 'Likely spam', count: 2 },
    ]);
    expect(result.current?.isActive).toBe(false);
  });

  it('is left out when no flag can be seen', () => {
    const { result } = renderHook(() =>
      useFlagsCategory({
        filters: {},
        setFilters: jest.fn(),
        likelySpamCount: undefined,
      })
    );

    expect(result.current).toBeUndefined();
  });

  it('shows one flag at a time', () => {
    const setFilters = jest.fn();
    const { result } = renderHook(() =>
      useFlagsCategory({
        filters: { likelySpam: true },
        setFilters,
        contentWarningsCount: 4,
        likelySpamCount: 2,
      })
    );

    expect(result.current?.selected).toEqual(['likelySpam']);
    result.current?.toggle('contentWarnings');
    result.current?.toggle('likelySpam');

    expect(setFilters.mock.calls).toEqual([
      [{ contentWarnings: true, likelySpam: false }],
      [{ contentWarnings: false, likelySpam: false }],
    ]);
  });
});
