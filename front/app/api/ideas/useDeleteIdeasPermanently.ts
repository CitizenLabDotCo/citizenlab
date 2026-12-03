import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';

import { invalidateAfterIdeaDelete } from './useDeleteIdea';

// All or nothing: when one input can't be deleted, none are.
const deleteIdeasPermanently = (ids: string[]) =>
  fetcher({
    path: '/ideas/bulk_destroy_permanently',
    action: 'delete',
    body: { ids },
  });

/** Deletes survey responses in the bin for good, before their time there is up. */
const useDeleteIdeasPermanently = () => {
  const queryClient = useQueryClient();

  return useMutation<unknown, CLErrors, string[]>({
    mutationFn: deleteIdeasPermanently,
    onSuccess: (_data, ids) => invalidateAfterIdeaDelete(queryClient, ids),
  });
};

export default useDeleteIdeasPermanently;
