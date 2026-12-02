import { useQuery } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';

import phaseQuestionsKeys from './keys';
import { IPhaseQuestion, isPending, PhaseQuestionsKeys } from './types';

const POLL_INTERVAL = 2000;

const fetchPhaseQuestion = (phaseId: string, id: string) =>
  fetcher<IPhaseQuestion>({
    path: `/phases/${phaseId}/questions/${id}`,
    action: 'get',
  });

/** A question waiting for its answer, polled until it has one. */
const usePhaseQuestion = (
  { phaseId, id }: { phaseId: string; id: string },
  { enabled }: { enabled: boolean }
) =>
  useQuery<IPhaseQuestion, CLErrors, IPhaseQuestion, PhaseQuestionsKeys>({
    queryKey: phaseQuestionsKeys.item({ id }),
    queryFn: () => fetchPhaseQuestion(phaseId, id),
    enabled,
    refetchInterval: ({ state }) => {
      const status = state.data?.data.attributes.status;
      return !status || isPending(status) ? POLL_INTERVAL : false;
    },
  });

export default usePhaseQuestion;
