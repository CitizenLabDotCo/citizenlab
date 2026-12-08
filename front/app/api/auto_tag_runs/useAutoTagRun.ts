import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import ideasKeys from 'api/ideas/keys';
import ideaFilterCountsKeys from 'api/ideas_filter_counts/keys';
import inputTopicsKeys from 'api/input_topics/keys';

import fetcher from 'utils/cl-react-query/fetcher';

import autoTagRunsKeys from './keys';
import { AutoTagRunsKeys, IAutoTagRun, isRunning } from './types';

const POLL_INTERVAL = 2000;

// Null when the phase has no run.
const fetchAutoTagRun = (phaseId: string) =>
  fetcher<IAutoTagRun | null>({
    path: `/phases/${phaseId}/auto_tag_run`,
    action: 'get',
  });

/**
 * The latest auto-tag run of a phase, polled while it runs. Once it is done,
 * the inputs and the project's tags are fetched again to show its tags.
 */
const useAutoTagRun = (phaseId: string, { enabled = true } = {}) => {
  const queryClient = useQueryClient();
  const queryKey = autoTagRunsKeys.item({ phaseId });

  return useQuery<
    IAutoTagRun | null,
    CLErrors,
    IAutoTagRun | null,
    AutoTagRunsKeys
  >({
    queryKey,
    queryFn: async () => {
      const previous = queryClient.getQueryData<IAutoTagRun | null>(queryKey);
      const run = await fetchAutoTagRun(phaseId);
      if (isRunning(previous?.data) && !isRunning(run?.data)) {
        queryClient.invalidateQueries({ queryKey: ideasKeys.lists() });
        queryClient.invalidateQueries({ queryKey: ideasKeys.items() });
        queryClient.invalidateQueries({ queryKey: ideaFilterCountsKeys.all() });
        queryClient.invalidateQueries({
          queryKey: ideaFilterCountsKeys.items(),
        });
        queryClient.invalidateQueries({ queryKey: inputTopicsKeys.all() });
      }
      return run;
    },
    enabled,
    refetchInterval: ({ state }) =>
      isRunning(state.data?.data) ? POLL_INTERVAL : false,
  });
};

export default useAutoTagRun;
