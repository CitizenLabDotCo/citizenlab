import { ideaData } from 'api/ideas/__mocks__/_mockServer';
import { IIdeaData } from 'api/ideas/types';

import { act, renderHook, waitFor } from 'utils/testUtils/rtl';

import headerSelectionHandler, { allSelectedState } from './headerSelection';
import useSelection from './useSelection';

const idea = (id: string): IIdeaData => ({ ...ideaData[0], id });
const listed = ['a', 'b', 'c', 'd'].map(idea);
// Every input that matches the filters, most of them not loaded yet.
const filtered = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map(idea);

const mockFetchAllIdeas = jest.fn();
jest.mock('api/ideas/fetchAllIdeas', () => ({
  __esModule: true,
  default: (...args: unknown[]) => mockFetchAllIdeas(...args),
}));

const filters = { projects: ['project'], phase: 'phase' };

describe('useSelection', () => {
  beforeEach(() => mockFetchAllIdeas.mockResolvedValue(filtered));

  it('keeps the ticks of rows scrolled out of view', () => {
    const { result } = renderHook(() => useSelection(listed, filters));

    act(() => result.current.selectShown(['a', 'b'], new Set(['a'])));
    act(() => result.current.selectShown(['c', 'd'], new Set(['d'])));

    expect(result.current.selectedIds).toEqual(['a', 'd']);
  });

  it('ticks every filtered input from the header, not only the loaded ones', async () => {
    const { result } = renderHook(() => useSelection(listed, filters));
    const handleSelection = () =>
      headerSelectionHandler({
        shownIds: ['a', 'b'],
        selectedIds: new Set(result.current.selectedIds),
        onSelectShown: result.current.selectShown,
        onSelectAll: result.current.selectAll,
        onClearSelection: result.current.clear,
      });

    act(() => handleSelection()('all'));

    await waitFor(() => expect(result.current.selectedIds).toHaveLength(7));
    expect(mockFetchAllIdeas).toHaveBeenCalledWith(filters);

    act(() => handleSelection()(new Set()));
    expect(result.current.selectedIds).toEqual([]);
  });

  it('shows the header ticked only once every filtered input is', () => {
    expect(allSelectedState(new Set(), 7)).toBe('none');
    expect(allSelectedState(new Set(['a', 'b']), 7)).toBe('some');
    expect(allSelectedState(new Set(filtered.map(({ id }) => id)), 7)).toBe(
      'all'
    );
  });

  it('ticks the rest from a part-ticked header', async () => {
    const { result } = renderHook(() => useSelection(listed, filters));
    act(() => result.current.selectShown(['a', 'b'], new Set(['a', 'b'])));

    // React Aria reports the rows in view all ticked, so a press unticks them.
    act(() =>
      headerSelectionHandler({
        shownIds: ['a', 'b'],
        selectedIds: new Set(result.current.selectedIds),
        total: 7,
        onSelectShown: result.current.selectShown,
        onSelectAll: result.current.selectAll,
        onClearSelection: result.current.clear,
      })(new Set())
    );

    await waitFor(() => expect(result.current.selectedIds).toHaveLength(7));
  });
});
