import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import { IIdeaQueryParameters } from 'api/ideas/types';

import fetcher from 'utils/cl-react-query/fetcher';

import tagSuggestionRunsKeys from './keys';
import { ITagSuggestionRun } from './types';

interface StartTagSuggestionRun {
  phaseId: string;
  // The parameters the inputs are listed with, so the run reads the same inputs.
  filters: IIdeaQueryParameters<string | string[]>;
}

const startTagSuggestionRun = ({ phaseId, filters }: StartTagSuggestionRun) =>
  fetcher<ITagSuggestionRun>({
    path: `/phases/${phaseId}/tag_suggestion_runs`,
    action: 'post',
    body: { filters },
  });

/** Asks AI which project tags fit the listed inputs. */
const useStartTagSuggestionRun = () => {
  const queryClient = useQueryClient();

  return useMutation<ITagSuggestionRun, CLErrors, StartTagSuggestionRun>({
    mutationFn: startTagSuggestionRun,
    onSuccess: (run) =>
      queryClient.setQueryData(
        tagSuggestionRunsKeys.item({ id: run.data.id }),
        run
      ),
  });
};

export default useStartTagSuggestionRun;
