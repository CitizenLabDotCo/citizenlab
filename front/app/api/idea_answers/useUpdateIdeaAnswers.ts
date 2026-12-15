import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import ideasKeys from 'api/ideas/keys';
import { IIdea } from 'api/ideas/types';
import { invalidateAfterIdeaUpdate } from 'api/ideas/useUpdateIdea';
import phaseInsightsKeys from 'api/phase_insights/keys';
import surveyResultsKeys from 'api/survey_results/keys';

import fetcher from 'utils/cl-react-query/fetcher';

import ideaAnswersKeys from './keys';
import { IIdeaAnswersUpdate } from './types';

const updateIdeaAnswers = ({ ideaId, answers, reason }: IIdeaAnswersUpdate) =>
  fetcher<IIdea>({
    path: `/ideas/${ideaId}/answers`,
    action: 'patch',
    body: { answers, reason },
  });

/** A manager changing the answers of a submitted survey response. */
const useUpdateIdeaAnswers = () => {
  const queryClient = useQueryClient();

  return useMutation<IIdea, CLErrors, IIdeaAnswersUpdate>({
    mutationFn: updateIdeaAnswers,
    onSuccess: (idea, { ideaId }) => {
      invalidateAfterIdeaUpdate(queryClient, [idea]);
      // The fetcher cached the response without `included`, which holds the
      // manager who typed it in.
      queryClient.invalidateQueries({ queryKey: ideasKeys.item({ id: ideaId }) });
      queryClient.invalidateQueries({
        queryKey: ideaAnswersKeys.list({ ideaId }),
      });
      queryClient.invalidateQueries({ queryKey: surveyResultsKeys.all() });
      queryClient.invalidateQueries({ queryKey: phaseInsightsKeys.all() });
    },
  });
};

export default useUpdateIdeaAnswers;
