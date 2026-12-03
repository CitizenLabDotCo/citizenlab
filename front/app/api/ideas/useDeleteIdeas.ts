import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import { deleteIdeas, invalidateAfterIdeaDelete } from './useDeleteIdea';

/** Deletes several inputs in one request. Survey responses go to the bin. */
const useDeleteIdeas = () => {
  const queryClient = useQueryClient();

  return useMutation<unknown, CLErrors, string[]>({
    mutationFn: deleteIdeas,
    onSuccess: (_data, ids) => invalidateAfterIdeaDelete(queryClient, ids),
  });
};

export default useDeleteIdeas;
