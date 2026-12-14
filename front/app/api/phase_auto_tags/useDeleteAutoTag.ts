import { useMutation, useQueryClient } from '@tanstack/react-query';

import analysisTagsKeys from 'api/analysis_tags/keys';

import fetcher from 'utils/cl-react-query/fetcher';

import { invalidateAutoTags } from './useInvalidateAutoTags';

type DeleteAutoTagParams = {
  analysisId: string;
  id: string;
  // Sent as the page closes: the request must outlive it.
  keepalive?: boolean;
};

const deleteAutoTag = ({ analysisId, id, keepalive }: DeleteAutoTagParams) =>
  fetcher({
    path: `/analyses/${analysisId}/tags/${id}`,
    action: 'delete',
    keepalive,
  });

/**
 * Deletes a tag of the phase's main analysis, through the analysis's tags
 * endpoint. Everything that reads it refreshes here, so it also does when
 * the delete is sent as Manage closes.
 */
const useDeleteAutoTag = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteAutoTag,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: analysisTagsKeys.lists() });
      invalidateAutoTags(queryClient);
    },
  });
};

export default useDeleteAutoTag;
