import { useQuery } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';

import pollOptionsKeys from './keys';
import {
  IPollQuestions,
  IPollQuestionsQueryParameters,
  PollQuestionsKeys,
} from './types';

const fetchQuestions = ({
  phaseId,
}: Pick<IPollQuestionsQueryParameters, 'phaseId'>) =>
  fetcher<IPollQuestions>({
    path: `/phases/${phaseId}/poll_questions`,
    action: 'get',
  });

const usePollQuestions = ({
  phaseId,
  enabled = true,
}: IPollQuestionsQueryParameters) => {
  return useQuery<IPollQuestions, CLErrors, IPollQuestions, PollQuestionsKeys>({
    queryKey: pollOptionsKeys.list({
      phaseId,
    }),
    queryFn: () => fetchQuestions({ phaseId }),
    enabled: enabled && !!phaseId,
  });
};

export default usePollQuestions;
