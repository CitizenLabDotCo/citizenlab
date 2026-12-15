import { useEffect, useRef } from 'react';

import { IIdeaData } from 'api/ideas/types';

import { PanelNavigation } from './SidePanel/PanelHeader';

// How far down a list loads in search of an input opened from a link. An
// input that isn't listed at all stops the search here.
const SEARCH_LIMIT = 500;

interface Props {
  openIdeaId: string | undefined;
  // The inputs loaded into the list so far.
  ideas: IIdeaData[] | undefined;
  total: number | undefined;
  hasMore: boolean;
  loadMore: () => Promise<IIdeaData[] | undefined>;
  onOpen: (ideaId: string) => void;
}

// The side panel's "k of n" and its previous and next buttons, across the
// whole list: next loads the following page when the list ends there.
const useListNavigation = ({
  openIdeaId,
  ideas = [],
  total,
  hasMore,
  loadMore,
  onOpen,
}: Props): PanelNavigation | undefined => {
  const index = ideas.findIndex((idea) => idea.id === openIdeaId);
  const isSearching =
    !!openIdeaId && index < 0 && hasMore && ideas.length < SEARCH_LIMIT;

  // Each newly loaded page can hold the input, or lead to the next one.
  const loadMoreRef = useRef(loadMore);
  loadMoreRef.current = loadMore;
  useEffect(() => {
    if (isSearching) loadMoreRef.current();
  }, [isSearching, ideas.length]);

  if (index < 0 || total === undefined) return undefined;

  const previous = index > 0 ? ideas.at(index - 1) : undefined;
  const next = ideas.at(index + 1);
  const isLast = index === ideas.length - 1;

  const openNextPage = async () => {
    const loaded = await loadMore();
    const first = loaded?.[index + 1];
    if (first) onOpen(first.id);
  };

  return {
    position: index + 1,
    total,
    onPrevious: previous ? () => onOpen(previous.id) : undefined,
    onNext: next
      ? () => onOpen(next.id)
      : isLast && hasMore
      ? openNextPage
      : undefined,
  };
};

export default useListNavigation;
