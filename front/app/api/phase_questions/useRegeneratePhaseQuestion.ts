import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CLErrorsWrapper } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';

import phaseQuestionsKeys from './keys';
import { IPhaseQuestion } from './types';

interface RegeneratePhaseQuestion {
  phaseId: string;
  id: string;
}

const regeneratePhaseQuestion = ({ phaseId, id }: RegeneratePhaseQuestion) =>
  fetcher<IPhaseQuestion>({
    path: `/phases/${phaseId}/questions/${id}/regenerate`,
    action: 'post',
    body: {},
  });

/** Answers a question again from the same inputs. The feedback starts over. */
const useRegeneratePhaseQuestion = () => {
  const queryClient = useQueryClient();

  return useMutation<IPhaseQuestion, CLErrorsWrapper, RegeneratePhaseQuestion>({
    mutationFn: regeneratePhaseQuestion,
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: phaseQuestionsKeys.lists(),
      }),
  });
};

export default useRegeneratePhaseQuestion;
