import { QueryClient, useQueryClient } from '@tanstack/react-query';

import ideasKeys from 'api/ideas/keys';
import ideaFilterCountsKeys from 'api/ideas_filter_counts/keys';

import phaseAutoTagsKeys from './keys';

/**
 * Refreshes what reads auto tags after the analysis tags or taggings changed:
 * the auto tags, their counts, and lists filtered by them. The analysis tag
 * and tagging hooks refresh only the analysis's own queries.
 */
export const invalidateAutoTags = (queryClient: QueryClient) => {
  queryClient.invalidateQueries({ queryKey: phaseAutoTagsKeys.all() });
  queryClient.invalidateQueries({ queryKey: ideaFilterCountsKeys.items() });
  queryClient.invalidateQueries({ queryKey: ideasKeys.lists() });
};

const useInvalidateAutoTags = () => {
  const queryClient = useQueryClient();

  return () => invalidateAutoTags(queryClient);
};

export default useInvalidateAutoTags;
