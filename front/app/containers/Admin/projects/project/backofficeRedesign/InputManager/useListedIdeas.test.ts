import { ideaData } from 'api/ideas/__mocks__/_mockServer';

import { act, renderHook } from 'utils/testUtils/rtl';

import useListedIdeas from './useListedIdeas';

const firstPage = { data: [ideaData[0]] };
const secondPage = { data: [ideaData[1]] };
const mockFetchNextPage = jest.fn();
let mockIsFetchingNextPage = false;

jest.mock('api/ideas/useInfiniteIdeas', () => ({
  __esModule: true,
  default: () => ({
    data: { pages: [firstPage] },
    isPlaceholderData: false,
    isError: false,
    refetch: jest.fn(),
    hasNextPage: true,
    isFetchingNextPage: mockIsFetchingNextPage,
    fetchNextPage: mockFetchNextPage,
  }),
}));

describe('useListedIdeas', () => {
  beforeEach(() =>
    mockFetchNextPage.mockResolvedValue({
      data: { pages: [firstPage, secondPage] },
    })
  );

  it('waits for the page on its way instead of dropping the call', async () => {
    mockIsFetchingNextPage = true;
    const { result } = renderHook(() => useListedIdeas({}));

    let loaded;
    await act(async () => {
      loaded = await result.current.loadMore();
    });

    expect(mockFetchNextPage).toHaveBeenCalledWith({ cancelRefetch: false });
    expect(loaded).toEqual([ideaData[0], ideaData[1]]);
  });
});
