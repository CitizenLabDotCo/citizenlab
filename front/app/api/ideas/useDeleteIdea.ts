import {
  QueryClient,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';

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

// All or nothing: when one input can't be deleted, none are. What managers
// delete goes to the bin when it can, where it can be restored for a while.
export const deleteIdeas = (ids: string[]) =>
  fetcher({
    path: '/ideas/bulk_destroy',
    action: 'delete',
    body: { ids },
  });

// Shared with batch deletes, which refresh once for the whole batch.
export const invalidateAfterIdeaDelete = (
  queryClient: QueryClient,
  ideaIds: string[]
) => {
  queryClient.invalidateQueries({
    queryKey: ideasKeys.lists(),
  });
  // An input in the bin still opens, showing it is deleted.
  queryClient.invalidateQueries({ queryKey: ideasKeys.items() });
  queryClient.invalidateQueries({ queryKey: ideaMarkersKeys.lists() });
  queryClient.invalidateQueries({ queryKey: ideaFilterCountsKeys.all() });
  queryClient.invalidateQueries({ queryKey: ideaFilterCountsKeys.items() });
  queryClient.invalidateQueries({ queryKey: userIdeaCountKeys.items() });
  // The deleted ideas have no images to refetch; an open view would get a 404.
  ideaIds.forEach((ideaId) =>
    queryClient.removeQueries({
      queryKey: ideaImagesKeys.list({ ideaId }),
    })
  );
  queryClient.invalidateQueries({
    queryKey: ideaImagesKeys.items(),
  });
  queryClient.invalidateQueries({ queryKey: projectsKeys.lists() });
  // Refresh the input status and email deliveries cards (adding or changing
  // an input can send automated emails).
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
