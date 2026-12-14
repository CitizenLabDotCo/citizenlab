import { useQueryClient } from '@tanstack/react-query';

import ideasKeys from 'api/ideas/keys';
import ideaFilterCountsKeys from 'api/ideas_filter_counts/keys';

import phaseAutoTagsKeys from './keys';

/**
 * Refreshes what reads auto tags after the analysis tags or taggings changed:
 * the auto tags, their counts, and lists filtered by them. Master's analysis
 * tag and tagging hooks only refresh the analysis's own queries.
 */
const useInvalidateAutoTags = () => {
  const queryClient = useQueryClient();

  return () => {
    queryClient.invalidateQueries({ queryKey: phaseAutoTagsKeys.all() });
    queryClient.invalidateQueries({ queryKey: ideaFilterCountsKeys.items() });
    queryClient.invalidateQueries({ queryKey: ideasKeys.lists() });
  };
};

export default useInvalidateAutoTags;
