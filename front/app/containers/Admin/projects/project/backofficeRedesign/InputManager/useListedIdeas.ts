import { IIdeaData, IIdeaQueryParameters } from 'api/ideas/types';
import useInfiniteIdeas from 'api/ideas/useInfiniteIdeas';

// Large enough that a quick scroll rarely reaches the end before the next page.
const PAGE_SIZE = 50;

// A Manage list, loaded a page at a time as it is scrolled. Not asked for
// while `enabled` is false: its ideas stay undefined, as while loading.
const useListedIdeas = (
  listParameters: IIdeaQueryParameters<string | string[]>,
  { enabled = true }: { enabled?: boolean } = {}
) => {
  const {
    data,
    isPlaceholderData,
    isError,
    refetch,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useInfiniteIdeas(
    { ...listParameters, 'page[size]': PAGE_SIZE },
    { enabled }
  );

  const ideas = data?.pages.flatMap((page) => page.data);

  // Resolves with the whole list once the next page is in. While that page
  // is on its way, a call waits for it instead of asking again.
  const loadMore = async (): Promise<IIdeaData[] | undefined> => {
    if (!hasNextPage || isPlaceholderData) return undefined;
    const result = await fetchNextPage({ cancelRefetch: false });
    return result.data?.pages.flatMap((page) => page.data);
  };

  return {
    ideas,
    isChanging: isPlaceholderData,
    isError,
    refetch,
    // The list shown while another one loads doesn't grow.
    hasMore: hasNextPage && !isPlaceholderData,
    isLoadingMore: isFetchingNextPage,
    loadMore,
  };
};

export default useListedIdeas;
