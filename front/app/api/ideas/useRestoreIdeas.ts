import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';

import { invalidateAfterIdeaDelete } from './useDeleteIdea';

// All or nothing: when one input can't be restored, none are.
const restoreIdeas = (ids: string[]) =>
  fetcher({
    path: '/ideas/bulk_restore',
    action: 'post',
    body: { ids },
  });

/** Takes deleted survey responses out of the bin, back as they were. */
const useRestoreIdeas = () => {
  const queryClient = useQueryClient();

  return useMutation<unknown, CLErrors, string[]>({
    mutationFn: restoreIdeas,
    // A restore changes the same lists and counts as a delete.
    onSuccess: (_data, ids) => invalidateAfterIdeaDelete(queryClient, ids),
  });
};

export default useRestoreIdeas;
