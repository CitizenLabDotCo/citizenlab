import { useQuery } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';

import tagSuggestionRunsKeys from './keys';
import { ITagSuggestionRun, TagSuggestionRunsKeys } from './types';

const POLL_INTERVAL = 2000;

const fetchTagSuggestionRun = (id?: string) =>
  fetcher<ITagSuggestionRun>({
    path: `/tag_suggestion_runs/${id}`,
    action: 'get',
  });

/** A tag suggestion run, polled until it has finished. */
const useTagSuggestionRun = (id?: string) =>
  useQuery<
    ITagSuggestionRun,
    CLErrors,
    ITagSuggestionRun,
    TagSuggestionRunsKeys
  >({
    queryKey: tagSuggestionRunsKeys.item({ id }),
    queryFn: () => fetchTagSuggestionRun(id),
    enabled: !!id,
    refetchInterval: ({ state }) => {
      const status = state.data?.data.attributes.status;
      return status === 'queued' || status === 'in_progress'
        ? POLL_INTERVAL
        : false;
    },
  });

export default useTagSuggestionRun;
