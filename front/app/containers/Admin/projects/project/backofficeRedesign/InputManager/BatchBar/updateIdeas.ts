import { QueryClient } from '@tanstack/react-query';

import { IIdea, IIdeaData, IIdeaUpdate } from 'api/ideas/types';
import { invalidateAfterIdeaUpdate, updateIdea } from 'api/ideas/useUpdateIdea';

import { inGroupsOf } from 'utils/helperUtils';

// A selection can span every page, too many requests to send at once.
const GROUP_SIZE = 10;

/**
 * Updates each input, a group at a time, and returns the ones that saved. The
 * requests go out without their mutation hooks, so the cache refreshes once
 * for the whole batch rather than after every input.
 */
const updateIdeas = async (
  queryClient: QueryClient,
  targets: IIdeaData[],
  requestBody: (idea: IIdeaData) => IIdeaUpdate
) => {
  const updated: IIdea[] = [];

  for (const group of inGroupsOf(targets, GROUP_SIZE)) {
    const results = await Promise.allSettled(
      group.map((idea) =>
        updateIdea({ id: idea.id, requestBody: requestBody(idea) })
      )
    );
    results.forEach((result) => {
      if (result.status === 'fulfilled') updated.push(result.value);
    });
  }

  if (updated.length > 0) invalidateAfterIdeaUpdate(queryClient, updated);
  return updated;
};

export default updateIdeas;
