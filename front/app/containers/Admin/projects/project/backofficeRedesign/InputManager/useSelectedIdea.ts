import { useRouter } from '@tanstack/react-router';

import { useSearch } from 'utils/router';

export default function useSelectedIdea() {
  const search = useSearch({ strict: false });
  const { history } = useRouter();
  const page = Math.max(1, parseInt(search.page ?? '1', 10) || 1);

  // Change the input and its page together so cancelling a draft prompt preserves both.
  const setSelectedIdeaId = (id: string | undefined, nextPage?: number) => {
    const url = new URL(history.location.href, window.location.origin);
    if (id) {
      url.searchParams.set('selected_idea_id', id);
    } else {
      url.searchParams.delete('selected_idea_id');
    }
    if (nextPage === 1) url.searchParams.delete('page');
    if (nextPage && nextPage > 1) {
      url.searchParams.set('page', String(nextPage));
    }

    history.replace(url.pathname + url.search + url.hash);
  };

  const selectedIdeaId = search.selected_idea_id;
  return {
    page,
    selectedIdeaId,
    setSelectedIdeaId,
    setPage: (next: number) => {
      if (next !== page) setSelectedIdeaId(selectedIdeaId, next);
    },
  };
}
