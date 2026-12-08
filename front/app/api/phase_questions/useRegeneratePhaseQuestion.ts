import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CLErrorsWrapper } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';

import phaseQuestionsKeys from './keys';
import { IPhaseQuestion } from './types';

interface RegeneratePhaseQuestion {
  phaseId: string;
  id: string;
  // Reads the inputs the question's scope lists now, so new ones count too.
  updateInputs?: boolean;
}

const regeneratePhaseQuestion = ({
  phaseId,
  id,
  updateInputs,
}: RegeneratePhaseQuestion) =>
  fetcher<IPhaseQuestion>({
    path: `/phases/${phaseId}/questions/${id}/regenerate`,
    action: 'post',
    body: updateInputs ? { update_inputs: true } : {},
  });

/**
 * Answers a question again, from the same inputs or from the ones its scope
 * lists now. The feedback starts over.
 */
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
