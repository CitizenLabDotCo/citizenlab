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

// Every chart draws from the report's stored answers, so a refresh means they
// all have to be fetched again.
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
