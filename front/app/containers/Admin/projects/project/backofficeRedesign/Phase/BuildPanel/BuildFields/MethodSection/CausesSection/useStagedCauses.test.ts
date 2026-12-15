import { ICauseData } from 'api/causes/types';

import { act, renderHook } from 'utils/testUtils/rtl';

import useStagedCauses, { moveItem } from './useStagedCauses';

const mockAddCause = jest.fn();
const mockDeleteCause = jest.fn();
const mockReorderCause = jest.fn();
let mockSave: () => Promise<void> = async () => {};

const cause = (id: string): ICauseData => ({
  id,
  type: 'cause',
  attributes: {
    title_multiloc: { en: id },
    description_multiloc: {},
    volunteers_count: 0,
    ordering: 0,
  },
  relationships: { phase: { data: { id: 'phase' } } },
});

jest.mock('api/causes/useCauses', () => () => ({
  data: { data: [cause('a'), cause('b'), cause('c')] },
}));
jest.mock('api/causes/useAddCause', () => () => ({
  mutateAsync: mockAddCause,
}));
jest.mock('api/causes/useUpdateCause', () => () => ({
  mutateAsync: jest.fn(),
}));
jest.mock('api/causes/useDeleteCause', () => () => ({
  mutateAsync: mockDeleteCause,
}));
jest.mock('api/causes/useReorderCause', () => () => ({
  mutateAsync: mockReorderCause,
}));
jest.mock('components/admin/PageSaveContext', () => ({
  useRegisterPageSaver: (
    _id: string,
    { save }: { save: () => Promise<void> }
  ) => {
    mockSave = save;
  },
}));

const ids = (list: { saved?: ICauseData; key: string }[]) =>
  list.map(({ saved, key }) => saved?.id ?? key);

describe('moveItem', () => {
  it('moves one item and keeps the rest in order', () => {
    expect(moveItem(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b']);
    expect(moveItem(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
  });
});

describe('useStagedCauses', () => {
  beforeEach(() => {
    mockAddCause.mockReset();
    mockDeleteCause.mockReset();
    mockReorderCause.mockReset();
    mockAddCause.mockResolvedValue({ data: cause('new') });
    mockDeleteCause.mockResolvedValue(undefined);
    mockReorderCause.mockResolvedValue(undefined);
  });

  it('keeps a moved cause in the stage until saved', () => {
    const { result } = renderHook(() => useStagedCauses('phase'));

    act(() => result.current.move(2, 0));

    expect(ids(result.current.list)).toEqual(['c', 'a', 'b']);
    expect(mockReorderCause).not.toHaveBeenCalled();
  });

  it('saves the order, only moving the causes that are out of place', async () => {
    const { result } = renderHook(() => useStagedCauses('phase'));

    act(() => result.current.move(2, 0));
    await act(() => mockSave());

    expect(mockReorderCause.mock.calls).toEqual([[{ id: 'c', ordering: 0 }]]);
  });

  it('places a new cause where it was dragged, after a deleted one is gone', async () => {
    const { result } = renderHook(() => useStagedCauses('phase'));

    act(() =>
      result.current.add({
        title_multiloc: { en: 'new' },
        description_multiloc: {},
      })
    );
    act(() => result.current.remove(result.current.list[1]));
    act(() => result.current.move(2, 0));
    await act(() => mockSave());

    expect(mockDeleteCause).toHaveBeenCalledWith('b');
    expect(mockReorderCause.mock.calls).toEqual([[{ id: 'new', ordering: 0 }]]);
  });

  it('sends nothing to reorder when the order did not change', async () => {
    const { result } = renderHook(() => useStagedCauses('phase'));

    act(() => result.current.move(0, 2));
    act(() => result.current.move(2, 0));
    await act(() => mockSave());

    expect(mockReorderCause).not.toHaveBeenCalled();
  });
});
