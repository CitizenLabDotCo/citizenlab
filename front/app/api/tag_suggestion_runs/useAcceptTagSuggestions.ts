import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import ideasKeys from 'api/ideas/keys';
import ideaFilterCountsKeys from 'api/ideas_filter_counts/keys';
import inputTopicsKeys from 'api/input_topics/keys';

import fetcher from 'utils/cl-react-query/fetcher';

import { TagSuggestionGroup } from './types';

interface AcceptTagSuggestions {
  runId: string;
  // The kept suggestions: each tag with the inputs to put it on.
  suggestions: TagSuggestionGroup[];
}

const acceptTagSuggestions = ({ runId, suggestions }: AcceptTagSuggestions) =>
  fetcher({
    path: `/tag_suggestion_runs/${runId}/accept`,
    action: 'post',
    body: { suggestions },
  });

/** Applies the kept suggestions as project tags, adding the kept new tags. */
const useAcceptTagSuggestions = () => {
  const queryClient = useQueryClient();

  return useMutation<unknown, CLErrors, AcceptTagSuggestions>({
    mutationFn: acceptTagSuggestions,
    // The run's own query is left alone: the run is deleted, so a refetch would fail.
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: inputTopicsKeys.all() }),
        queryClient.invalidateQueries({ queryKey: ideasKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: ideasKeys.items() }),
        queryClient.invalidateQueries({ queryKey: ideaFilterCountsKeys.all() }),
      ]),
  });
};

export default useAcceptTagSuggestions;
