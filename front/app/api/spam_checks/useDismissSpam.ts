import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import ideasKeys from 'api/ideas/keys';
import ideaFilterCountsKeys from 'api/ideas_filter_counts/keys';

import fetcher from 'utils/cl-react-query/fetcher';

// All or nothing: when one input can't be changed, none are.
const dismissSpam = (ideaIds: string[]) =>
  fetcher({
    path: '/ideas/spam_checks/dismiss',
    action: 'patch',
    body: { ids: ideaIds },
  });

/** A manager marking inputs as not spam. They are only flagged again for a new reason. */
const useDismissSpam = () => {
  const queryClient = useQueryClient();

  return useMutation<unknown, CLErrors, string[]>({
    mutationFn: dismissSpam,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ideasKeys.lists() });
      queryClient.invalidateQueries({ queryKey: ideasKeys.items() });
      queryClient.invalidateQueries({ queryKey: ideaFilterCountsKeys.all() });
      queryClient.invalidateQueries({ queryKey: ideaFilterCountsKeys.items() });
    },
  });
};

export default useDismissSpam;
