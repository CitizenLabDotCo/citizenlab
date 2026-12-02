import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';

import reportingQueryKeys from './keys';
import { IQuerySnapshotRefresh } from './types';

const refreshSnapshots = ({ layoutId }: { layoutId: string }) =>
  fetcher<IQuerySnapshotRefresh>({
    path: `/content_builder_layouts/${layoutId}/refresh_snapshots`,
    action: 'post',
    body: {},
  });

/**
 * Runs every query the report has stored an answer for again, and keeps the new
 * answers: the moment the report stops showing the numbers it was written with
 * and starts showing today's.
 *
 * It is all of them or none — the report is one picture of one moment, and half a
 * refresh would date its charts differently. Every chart reads from those stored
 * answers, so they are all dropped from the cache afterwards.
 */
const useRefreshSnapshots = () => {
  const queryClient = useQueryClient();

  return useMutation<IQuerySnapshotRefresh, CLErrors, { layoutId: string }>({
    mutationFn: refreshSnapshots,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: reportingQueryKeys.items() });
    },
  });
};

export default useRefreshSnapshots;
