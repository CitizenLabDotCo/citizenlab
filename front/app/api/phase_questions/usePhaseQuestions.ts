import { useQuery } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';

import phaseQuestionsKeys from './keys';
import { IPhaseQuestions, PhaseQuestionsKeys } from './types';

const fetchPhaseQuestions = (phaseId: string) =>
  fetcher<IPhaseQuestions>({
    path: `/phases/${phaseId}/questions`,
    action: 'get',
  });

/** The questions asked to AI about the inputs of a phase, the oldest first. */
const usePhaseQuestions = (phaseId: string) =>
  useQuery<IPhaseQuestions, CLErrors, IPhaseQuestions, PhaseQuestionsKeys>({
    queryKey: phaseQuestionsKeys.list({ phaseId }),
    queryFn: () => fetchPhaseQuestions(phaseId),
  });

export default usePhaseQuestions;
