import { useQuery } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';

import phaseQuestionsKeys from './keys';
import { IPhaseQuestions, PhaseQuestionsKeys } from './types';

const fetchPhaseQuestions = (phaseId: string, chatId?: string) =>
  fetcher<IPhaseQuestions>({
    path: `/phases/${phaseId}/questions`,
    action: 'get',
    queryParams: { chat_id: chatId },
  });

/** The questions of a chat with AI about the inputs of a phase, the oldest first. */
const usePhaseQuestions = (phaseId: string, chatId: string | undefined) =>
  useQuery<IPhaseQuestions, CLErrors, IPhaseQuestions, PhaseQuestionsKeys>({
    queryKey: phaseQuestionsKeys.list({ phaseId, chatId }),
    queryFn: () => fetchPhaseQuestions(phaseId, chatId),
    enabled: !!chatId,
  });

export default usePhaseQuestions;
