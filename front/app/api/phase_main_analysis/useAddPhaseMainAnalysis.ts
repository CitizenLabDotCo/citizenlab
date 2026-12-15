import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import analysesKeys from 'api/analyses/keys';
import phaseAutoTagsKeys from 'api/phase_auto_tags/keys';

import fetcher from 'utils/cl-react-query/fetcher';

import { IPhaseMainAnalysis } from './types';

const addPhaseMainAnalysis = (phaseId: string) =>
  fetcher<IPhaseMainAnalysis>({
    path: `/phases/${phaseId}/main_analysis`,
    action: 'post',
    body: {},
  });

/** The phase's main analysis, made first if there is none (the one Ask AI uses). */
const useAddPhaseMainAnalysis = () => {
  const queryClient = useQueryClient();

  return useMutation<IPhaseMainAnalysis, CLErrors, string>({
    mutationFn: addPhaseMainAnalysis,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: analysesKeys.lists() });
      queryClient.invalidateQueries({ queryKey: phaseAutoTagsKeys.all() });
    },
  });
};

export default useAddPhaseMainAnalysis;
