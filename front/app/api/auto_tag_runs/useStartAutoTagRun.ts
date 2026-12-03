import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import { IIdeaQueryParameters } from 'api/ideas/types';

import fetcher from 'utils/cl-react-query/fetcher';

import autoTagRunsKeys from './keys';
import { AutoTaggingMethod, IAutoTagRun } from './types';

interface StartAutoTagRun {
  phaseId: string;
  autoTaggingMethod: AutoTaggingMethod;
  // The project tags to classify into, for the label methods.
  topicIds: string[];
  // The parameters the inputs are listed with, so the run tags the same inputs.
  filters: IIdeaQueryParameters<string | string[]>;
}

const startAutoTagRun = ({
  phaseId,
  autoTaggingMethod,
  topicIds,
  filters,
}: StartAutoTagRun) =>
  fetcher<IAutoTagRun>({
    path: `/phases/${phaseId}/auto_tag_run`,
    action: 'post',
    body: {
      auto_tag_run: {
        auto_tagging_method: autoTaggingMethod,
        topic_ids: topicIds,
      },
      filters,
    },
  });

/** Auto-tags the listed inputs with an AI analysis method. */
const useStartAutoTagRun = () => {
  const queryClient = useQueryClient();

  return useMutation<IAutoTagRun, CLErrors, StartAutoTagRun>({
    mutationFn: startAutoTagRun,
    onSuccess: (run, { phaseId }) =>
      queryClient.setQueryData(autoTagRunsKeys.item({ phaseId }), run),
  });
};

export default useStartAutoTagRun;
