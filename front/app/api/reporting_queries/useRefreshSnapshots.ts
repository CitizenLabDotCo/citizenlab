import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import reportEditsKeys from 'api/report_edits/keys';

import fetcher from 'utils/cl-react-query/fetcher';

import reportingQueryKeys from './keys';
import { IQuerySnapshotRefresh } from './types';

const refreshSnapshots = ({ layoutId }: { layoutId: string }) =>
  fetcher<IQuerySnapshotRefresh>({
    path: `/content_builder_layouts/${layoutId}/refresh_snapshots`,
    action: 'post',
    body: {},
  });

const useRefreshSnapshots = () => {
  const queryClient = useQueryClient();

  return useMutation<IQuerySnapshotRefresh, CLErrors, { layoutId: string }>({
    mutationFn: refreshSnapshots,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: reportingQueryKeys.items() });
      // A refresh is an entry in the report's version history.
      queryClient.invalidateQueries({ queryKey: reportEditsKeys.lists() });
    },
  });
};

export default useRefreshSnapshots;
