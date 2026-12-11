import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import ideasKeys from 'api/ideas/keys';
import ideaFilterCountsKeys from 'api/ideas_filter_counts/keys';

import fetcher from 'utils/cl-react-query/fetcher';

export interface IdeaTagsUpdate {
  ideaIds: string[];
  addTagIds?: string[];
  removeTagIds?: string[];
}

// All or nothing: when one input or tag can't be changed, none are.
const updateIdeaTags = ({ ideaIds, addTagIds, removeTagIds }: IdeaTagsUpdate) =>
  fetcher({
    path: '/ideas/bulk_tags',
    action: 'patch',
    body: {
      ids: ideaIds,
      add_topic_ids: addTagIds ?? [],
      remove_topic_ids: removeTagIds ?? [],
    },
  });

/** A manager adding or removing project tags on inputs: ideas and survey responses alike. */
const useUpdateIdeaTags = () => {
  const queryClient = useQueryClient();

  return useMutation<unknown, CLErrors, IdeaTagsUpdate>({
    mutationFn: updateIdeaTags,
    // Waits for the refetch, so the caller's onSettled sees the saved tags.
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ideasKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: ideasKeys.items() }),
        queryClient.invalidateQueries({ queryKey: ideaFilterCountsKeys.all() }),
        queryClient.invalidateQueries({
          queryKey: ideaFilterCountsKeys.items(),
        }),
      ]),
  });
};

export default useUpdateIdeaTags;
