import { QueryClient } from '@tanstack/react-query';

import {
  deleteIdeas,
  invalidateAfterIdeaDelete,
} from 'api/ideas/useDeleteIdea';

// Deletes the responses at once, as the idea batch delete does, then refreshes
// the list and the counts. Resolves to whether the delete went through.
const sendResponseDelete = async (queryClient: QueryClient, ids: string[]) => {
  try {
    await deleteIdeas(ids);
  } catch {
    return false;
  }

  invalidateAfterIdeaDelete(queryClient, ids);
  return true;
};

export default sendResponseDelete;
