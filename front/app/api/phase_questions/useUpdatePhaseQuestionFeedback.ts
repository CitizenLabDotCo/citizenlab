import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';

import phaseQuestionsKeys from './keys';
import { IPhaseQuestion, PhaseQuestionFeedback } from './types';

interface UpdateFeedback {
  phaseId: string;
  id: string;
  // Null takes the feedback back.
  feedback: PhaseQuestionFeedback | null;
}

const updateFeedback = ({ phaseId, id, feedback }: UpdateFeedback) =>
  fetcher<IPhaseQuestion>({
    path: `/phases/${phaseId}/questions/${id}`,
    action: 'patch',
    body: { question: { feedback } },
  });

/** A manager's thumbs up or down on an answer. */
const useUpdatePhaseQuestionFeedback = () => {
  const queryClient = useQueryClient();

  return useMutation<IPhaseQuestion, CLErrors, UpdateFeedback>({
    mutationFn: updateFeedback,
    onSuccess: (question) => {
      queryClient.setQueryData(
        phaseQuestionsKeys.item({ id: question.data.id }),
        question
      );
      return queryClient.invalidateQueries({
        queryKey: phaseQuestionsKeys.lists(),
      });
    },
  });
};

export default useUpdatePhaseQuestionFeedback;
