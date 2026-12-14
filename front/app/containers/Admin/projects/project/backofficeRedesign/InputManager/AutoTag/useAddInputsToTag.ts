import { useQueryClient } from '@tanstack/react-query';

import fetchAllIdeas from 'api/ideas/fetchAllIdeas';
import { IIdea, IIdeaQueryParameters } from 'api/ideas/types';
import { invalidateAfterIdeaUpdate, updateIdea } from 'api/ideas/useUpdateIdea';

import { inGroupsOf } from 'utils/helperUtils';

import { topicIds } from '../utils';

// As the batch bar: a few inputs at a time.
const GROUP_SIZE = 10;

/**
 * Puts a project tag on the ticked inputs, else on all the listed ones, the
 * way the batch bar does: an update of each input's tags.
 */
const useAddInputsToTag = (
  listFilters: IIdeaQueryParameters<string | string[]>,
  selectedIds: string[]
) => {
  const queryClient = useQueryClient();

  return async (tagId: string) => {
    const ideas = await fetchAllIdeas(
      selectedIds.length > 0
        ? { ...listFilters, ideas: selectedIds }
        : listFilters
    );
    const targets = ideas.filter((idea) => !topicIds(idea).includes(tagId));
    const updated: IIdea[] = [];

    for (const group of inGroupsOf(targets, GROUP_SIZE)) {
      const results = await Promise.allSettled(
        group.map((idea) =>
          updateIdea({
            id: idea.id,
            requestBody: { topic_ids: [...topicIds(idea), tagId] },
          })
        )
      );
      results.forEach((result) => {
        if (result.status === 'fulfilled') updated.push(result.value);
      });
    }

    if (updated.length > 0) invalidateAfterIdeaUpdate(queryClient, updated);
  };
};

export default useAddInputsToTag;
