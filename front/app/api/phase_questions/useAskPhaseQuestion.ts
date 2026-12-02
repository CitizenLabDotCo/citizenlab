import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CLErrorsWrapper } from 'typings';

import { IIdeaQueryParameters } from 'api/ideas/types';

import fetcher from 'utils/cl-react-query/fetcher';

import phaseQuestionsKeys from './keys';
import { IPhaseQuestion } from './types';

interface AskPhaseQuestion {
  phaseId: string;
  question: string;
  // The parameters the inputs are listed with, so AI reads the same inputs.
  filters: IIdeaQueryParameters<string | string[]>;
}

const askPhaseQuestion = ({ phaseId, question, filters }: AskPhaseQuestion) =>
  fetcher<IPhaseQuestion>({
    path: `/phases/${phaseId}/questions`,
    action: 'post',
    body: { question, filters },
  });

/** Asks AI a question about the listed inputs. */
const useAskPhaseQuestion = () => {
  const queryClient = useQueryClient();

  return useMutation<IPhaseQuestion, CLErrorsWrapper, AskPhaseQuestion>({
    mutationFn: askPhaseQuestion,
    onSuccess: (question, { phaseId }) => {
      queryClient.setQueryData(
        phaseQuestionsKeys.item({ id: question.data.id }),
        question
      );
      return queryClient.invalidateQueries({
        queryKey: phaseQuestionsKeys.list({ phaseId }),
      });
    },
  });
};

export default useAskPhaseQuestion;
