import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import ideasKeys from 'api/ideas/keys';
import { IIdea } from 'api/ideas/types';
import ideaFilterCountsKeys from 'api/ideas_filter_counts/keys';
import phaseInsightsKeys from 'api/phase_insights/keys';
import { invalidateProjectPhases } from 'api/phases/invalidateProjectPhases';
import projectsKeys from 'api/projects/keys';
import submissionsCountKeys from 'api/submission_count/keys';
import surveyResultsKeys from 'api/survey_results/keys';

import fetcher from 'utils/cl-react-query/fetcher';

import { IManualResponseAdd } from './types';

const addManualResponse = ({ phaseId, channel, answers }: IManualResponseAdd) =>
  fetcher<IIdea>({
    path: `/phases/${phaseId}/manual_responses`,
    action: 'post',
    body: { channel, answers },
  });

/** A manager adding a survey response received offline, e.g. on paper. */
const useAddManualResponse = () => {
  const queryClient = useQueryClient();

  return useMutation<IIdea, CLErrors, IManualResponseAdd>({
    mutationFn: addManualResponse,
    onSuccess: (idea) => {
      // The panel opens on it next. The fetcher caches it without `included`,
      // which holds the manager who typed it in.
      queryClient.setQueryData(ideasKeys.item({ id: idea.data.id }), idea);

      queryClient.invalidateQueries({ queryKey: ideasKeys.lists() });
      queryClient.invalidateQueries({ queryKey: ideaFilterCountsKeys.all() });
      queryClient.invalidateQueries({ queryKey: ideaFilterCountsKeys.items() });
      queryClient.invalidateQueries({ queryKey: submissionsCountKeys.items() });
      queryClient.invalidateQueries({ queryKey: surveyResultsKeys.all() });
      queryClient.invalidateQueries({ queryKey: phaseInsightsKeys.all() });

      const projectId = idea.data.relationships.project.data.id;
      queryClient.invalidateQueries({
        queryKey: projectsKeys.item({ id: projectId }),
      });
      invalidateProjectPhases(queryClient, projectId);
    },
  });
};

export default useAddManualResponse;
