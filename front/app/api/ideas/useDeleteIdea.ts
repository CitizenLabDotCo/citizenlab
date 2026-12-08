import {
  QueryClient,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';

import analyticsKeys from 'api/analytics/keys';
import graphDataUnitKeys from 'api/graph_data_units/keys';
import ideaImagesKeys from 'api/idea_images/keys';
import ideaMarkersKeys from 'api/idea_markers/keys';
import ideaFilterCountsKeys from 'api/ideas_filter_counts/keys';
import { importedIdeasKeys } from 'api/import_ideas/keys';
import projectsKeys from 'api/projects/keys';
import userIdeaCountKeys from 'api/user_ideas_count/keys';

import fetcher from 'utils/cl-react-query/fetcher';

import ideasKeys from './keys';

export const deleteIdea = (id: string) =>
  fetcher({
    path: `/ideas/${id}`,
    action: 'delete',
  });

// Shared with batch deletes, which refresh once for the whole batch.
export const invalidateAfterIdeaDelete = (
  queryClient: QueryClient,
  ideaIds: string[]
) => {
  queryClient.invalidateQueries({
    queryKey: ideasKeys.lists(),
  });
  queryClient.invalidateQueries({ queryKey: ideaMarkersKeys.lists() });
  queryClient.invalidateQueries({ queryKey: ideaFilterCountsKeys.all() });
  queryClient.invalidateQueries({ queryKey: ideaFilterCountsKeys.items() });
  queryClient.invalidateQueries({ queryKey: userIdeaCountKeys.items() });
  ideaIds.forEach((ideaId) =>
    queryClient.invalidateQueries({
      queryKey: ideaImagesKeys.list({ ideaId }),
    })
  );
  queryClient.invalidateQueries({
    queryKey: ideaImagesKeys.items(),
  });
  queryClient.invalidateQueries({ queryKey: projectsKeys.lists() });
  queryClient.invalidateQueries({
    queryKey: analyticsKeys.all(),
  });
  // The dashboard cards an input change can alter: input status, and email
  // deliveries (adding or changing an input can send automated emails).
  // These keys match the queries whatever their props.
  queryClient.invalidateQueries({
    queryKey: graphDataUnitKeys.item({
      resolved_name: 'InputStatusWidget',
      props: {},
    }),
  });
  queryClient.invalidateQueries({
    queryKey: graphDataUnitKeys.item({
      resolved_name: 'EmailDeliveriesWidget',
      props: {},
    }),
  });
  queryClient.invalidateQueries({
    queryKey: importedIdeasKeys.all(),
  });
};

const useDeleteIdea = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteIdea,
    onSuccess: (_data, ideaId) => {
      invalidateAfterIdeaDelete(queryClient, [ideaId]);
    },
  });
};

export default useDeleteIdea;
