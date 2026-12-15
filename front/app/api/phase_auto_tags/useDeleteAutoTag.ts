import { useMutation, useQueryClient } from '@tanstack/react-query';

import analysisTagsKeys from 'api/analysis_tags/keys';

import fetcher from 'utils/cl-react-query/fetcher';

import { invalidateAutoTags } from './useInvalidateAutoTags';

type DeleteAutoTagParams = {
  analysisId: string;
  id: string;
};

const deleteAutoTag = ({ analysisId, id }: DeleteAutoTagParams) =>
  fetcher({
    path: `/analyses/${analysisId}/tags/${id}`,
    action: 'delete',
  });

/**
 * Deletes a tag of the phase's main analysis, through the analysis's tags
 * endpoint. Everything that reads it refreshes here.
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
